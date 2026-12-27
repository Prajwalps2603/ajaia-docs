import { readFile } from "node:fs/promises";
import { expect, test, type Browser, type Page } from "@playwright/test";

type Account = "maya" | "leo" | "priya";

// Maya owns every document made here. Each test removes its own, because these
// tests also run against the live app.
const created: string[] = [];

test.afterEach(async ({ playwright, baseURL }) => {
  const maya = await playwright.request.newContext({ baseURL });
  await maya.post("/api/session", { data: { userId: "u_maya" } });
  for (const url of created.splice(0)) {
    const response = await maya.delete(`/api/documents/${url.split("/").pop()}`);
    expect(response.ok()).toBe(true);
  }
  await maya.dispose();
});

/** Opens a separate browser session signed in as one of the demo accounts. */
async function signIn(browser: Browser, account: Account): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  const response = await page.request.post("/api/session", { data: { userId: `u_${account}` } });
  expect(response.ok()).toBe(true);
  return page;
}

async function createDocument(page: Page, title: string): Promise<string> {
  await page.goto("/");
  await page.getByRole("button", { name: "New document" }).click();
  await page.waitForURL(/\/docs\//);
  created.push(page.url());
  await page.getByLabel("Document title").fill(title);
  await page.getByLabel("Document title").press("Enter");
  return page.url();
}

async function share(page: Page, email: string, access: "Can edit" | "View only") {
  await page.getByRole("button", { name: "Share", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Email address").fill(email);
  await dialog.getByLabel("Access for new person").selectOption(access);
  await dialog.getByRole("button", { name: "Share", exact: true }).click();
  await expect(dialog.getByRole("listitem").filter({ hasText: email })).toBeVisible();
  await dialog.getByRole("button", { name: "Done" }).click();
}

const body = (page: Page) => page.getByLabel("Document content");
const saved = (page: Page) => expect(page.locator(".status")).toHaveText("Saved");
const uniqueTitle = (name: string) => `${name} ${Math.random().toString(36).slice(2, 8)}`;

test("signs in, writes a formatted document and finds it again after a reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Maya Chen/ }).click();
  await expect(page.getByRole("heading", { name: "Maya's desk" })).toBeVisible();

  const title = uniqueTitle("Formatting");
  await createDocument(page, title);
  await body(page).click();
  await page.getByLabel("Text style").selectOption("Heading 1");
  await page.keyboard.type("Big heading");
  await page.keyboard.press("Enter");
  for (const [button, text] of [["Bold", "strong"], ["Italic", "slanted"], ["Underline", "lined"]] as const) {
    await page.getByRole("button", { name: button }).click();
    await page.keyboard.type(text);
    await page.getByRole("button", { name: button }).click();
    await page.keyboard.type(" ");
  }
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Numbered list" }).click();
  await page.keyboard.type("first");
  await page.keyboard.press("Enter");
  await page.keyboard.type("second");
  await saved(page);

  await page.reload();
  await expect(body(page).locator("h1")).toHaveText("Big heading");
  await expect(body(page).locator("strong")).toHaveText("strong");
  await expect(body(page).locator("em")).toHaveText("slanted");
  await expect(body(page).locator("u")).toHaveText("lined");
  await expect(body(page).locator("ol > li")).toHaveText(["first", "second"]);

  await page.getByRole("link", { name: "← Documents" }).click();
  await page.getByRole("region", { name: "Owned by you" }).getByRole("link", { name: title }).click();
  await expect(body(page).locator("h1")).toHaveText("Big heading");
});

test("shares with an editor, whose changes reach the owner's open page", async ({ browser }) => {
  const [maya, leo] = await Promise.all([signIn(browser, "maya"), signIn(browser, "leo")]);
  const title = uniqueTitle("Shared");
  const url = await createDocument(maya, title);

  await leo.goto(url);
  await expect(leo.getByRole("heading", { name: "Document not available" })).toBeVisible();

  await share(maya, "leo@example.com", "Can edit");
  await leo.goto("/");
  await expect(leo.getByRole("region", { name: "Owned by you" }).getByRole("link", { name: title })).toHaveCount(0);
  await leo.getByRole("region", { name: "Shared with you" }).getByRole("link", { name: title }).click();
  await body(leo).click();
  await leo.keyboard.type("Hello from Leo");
  await saved(leo);

  await expect(body(maya)).toContainText("Hello from Leo");
});

test("gives a viewer a read-only page and removes it when access ends", async ({ browser }) => {
  const [maya, priya] = await Promise.all([signIn(browser, "maya"), signIn(browser, "priya")]);
  const title = uniqueTitle("View only");
  const url = await createDocument(maya, title);
  await share(maya, "priya@example.com", "View only");

  await priya.goto(url);
  await expect(priya.getByRole("heading", { name: title })).toBeVisible();
  await expect(priya.locator(".status")).toHaveText("View only");
  await expect(body(priya)).toHaveAttribute("contenteditable", "false");
  await expect(priya.getByRole("toolbar")).toHaveCount(0);

  await maya.getByRole("button", { name: "Share", exact: true }).click();
  await maya.getByRole("button", { name: "Remove Priya Shah" }).click();
  await expect(priya.getByRole("alert").filter({ hasText: "don't have access" })).toBeVisible();
});

test("asks what to do when two people edit at once, without losing either version", async ({ browser }) => {
  const [maya, leo] = await Promise.all([signIn(browser, "maya"), signIn(browser, "leo")]);
  const url = await createDocument(maya, uniqueTitle("Conflict"));
  await share(maya, "leo@example.com", "Can edit");
  await leo.goto(url);
  await expect(body(leo)).toBeVisible();

  // Hold Maya's save back until Leo's has gone through.
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  await maya.route("**/api/documents/*", async (route) => {
    if (route.request().method() === "PATCH") await held;
    await route.continue();
  });
  await body(maya).click();
  await maya.keyboard.type("Maya's words");
  await body(leo).click();
  await leo.keyboard.type("Leo's words");
  await saved(leo);
  release();

  await expect(maya.getByText("Leo Martins saved a newer version.")).toBeVisible();
  await expect(body(maya)).toContainText("Maya's words");
  await maya.getByRole("button", { name: "Replace it with mine" }).click();
  await saved(maya);
  await expect(body(leo)).toContainText("Maya's words");
});

test("imports a Markdown file, explains why others are rejected, and exports the latest text", async ({ browser }) => {
  const page = await signIn(browser, "maya");
  await page.goto("/");
  const picker = page.getByLabel("File to import");

  // An unsupported file, dropped anywhere on the page.
  const dropped = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(["x"], "photo.png", { type: "image/png" }));
    return transfer;
  });
  await page.dispatchEvent("main", "drop", { dataTransfer: dropped });
  await expect(page.getByRole("alert").filter({ hasText: "Only .txt, .md, .docx files" })).toBeVisible();

  const title = uniqueTitle("Imported");
  await picker.setInputFiles({
    name: `${title}.md`,
    mimeType: "text/markdown",
    buffer: Buffer.from("## Agenda\n\n- **Budget**\n- Hiring"),
  });
  await page.waitForURL(/\/docs\//);
  created.push(page.url());
  await expect(page.getByLabel("Document title")).toHaveValue(title);
  await expect(body(page).locator("h2")).toHaveText("Agenda");
  await expect(body(page).locator("li strong")).toHaveText("Budget");

  // Export straight after typing, before autosave would have run.
  await body(page).getByText("Hiring").click();
  await page.keyboard.press("End");
  await page.keyboard.type(" plan");
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Export .md" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe(`${title}.md`);
  expect(await readFile(await file.path(), "utf8")).toMatch(/## Agenda\s+-\s+\*\*Budget\*\*\s+-\s+Hiring plan/);
});

test("asks in its own popup before deleting, and keeps the document if cancelled", async ({ browser }) => {
  const page = await signIn(browser, "maya");
  const title = uniqueTitle("Delete");
  await createDocument(page, title);
  await page.getByRole("link", { name: "← Documents" }).click();

  const sheet = page.getByRole("link", { name: title });
  const trash = page.getByRole("button", { name: `Delete ${title}` });
  const popup = page.getByRole("dialog", { name: "Delete this document?" });

  await trash.click();
  await popup.getByRole("button", { name: "Cancel" }).click();
  await expect(popup).toHaveCount(0);
  await expect(sheet).toBeVisible();

  await trash.click();
  await popup.getByRole("button", { name: "Delete" }).click();
  await expect(sheet).toHaveCount(0);
  created.pop(); // already gone, so there's nothing to clean up
});

test("keeps fonts, colours and alignment after a reload, and inserts from the menu", async ({ browser }) => {
  const page = await signIn(browser, "maya");
  await createDocument(page, uniqueTitle("Styles"));
  await body(page).click();
  await page.keyboard.type("Styled line");
  await page.keyboard.press("Shift+Home");
  await page.getByLabel("Font", { exact: true }).selectOption({ label: "Georgia" });
  await page.getByRole("button", { name: "Bigger text" }).click();
  await page.getByRole("button", { name: "Text colour", exact: true }).click();
  await page.getByRole("button", { name: "Red", exact: true }).click();
  await page.getByRole("button", { name: "Highlight", exact: true }).click();
  await page.getByRole("button", { name: "Yellow", exact: true }).click();
  await page.getByRole("button", { name: "Align centre" }).click();
  await page.keyboard.press("End");
  await page.getByRole("button", { name: "Insert", exact: true }).click();
  await page.getByRole("button", { name: "Divider line" }).click();
  await expect(body(page).locator("hr")).toHaveCount(1);
  await saved(page);

  await page.reload();
  const styled = body(page).locator("span[style]");
  await expect(styled).toHaveCSS("color", "rgb(192, 57, 43)");
  await expect(styled).toHaveCSS("background-color", "rgb(255, 242, 154)");
  await expect(styled).toHaveCSS("font-family", "Georgia, serif");
  await expect(styled).toHaveCSS("font-size", "18px");
  await expect(body(page).locator("p").first()).toHaveCSS("text-align", "center");
  await expect(body(page).locator("hr")).toHaveCount(1);
});
