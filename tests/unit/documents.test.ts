import { createClient, type Client } from "@libsql/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { initialise } from "@/lib/db";
import {
  createDocument,
  deleteDocument,
  getDocument,
  listDocuments,
  listShares,
  removeShare,
  renameDocument,
  saveContent,
  shareDocument,
} from "@/lib/documents";

// These run the real queries against a real, in-memory SQLite database.
const [maya, leo, priya] = ["u_maya", "u_leo", "u_priya"];
let db: Client;
let id: string;

beforeEach(async () => {
  db = await initialise(createClient({ url: ":memory:" }));
  ({ id } = await createDocument(db, maya, { title: "Plan", content: "<p>First</p>" }));
});

afterEach(() => db.close());

describe("access", () => {
  it("hides a document from people it isn't shared with", async () => {
    await expect(getDocument(db, leo, id)).rejects.toMatchObject({ status: 404 });
    await expect(saveContent(db, leo, id, "<p>x</p>", 1)).rejects.toMatchObject({ status: 404 });
    await expect(renameDocument(db, leo, id, "x")).rejects.toMatchObject({ status: 404 });
    await expect(listShares(db, leo, id)).rejects.toMatchObject({ status: 404 });
    await expect(shareDocument(db, leo, id, "leo@example.com", "editor")).rejects.toMatchObject({ status: 404 });
    await expect(deleteDocument(db, leo, id)).rejects.toMatchObject({ status: 404 });
    expect((await listDocuments(db, leo)).map((d) => d.id)).not.toContain(id);
  });

  it("lets a viewer read but not change anything", async () => {
    await shareDocument(db, maya, id, "priya@example.com", "viewer");

    expect(await getDocument(db, priya, id)).toMatchObject({ role: "viewer", content: "<p>First</p>" });
    await expect(saveContent(db, priya, id, "<p>x</p>", 1)).rejects.toMatchObject({ status: 403 });
    await expect(renameDocument(db, priya, id, "x")).rejects.toMatchObject({ status: 403 });
    expect(await getDocument(db, maya, id)).toMatchObject({ title: "Plan", content: "<p>First</p>" });
  });

  it("lets an editor change content and title, but not share or delete", async () => {
    await shareDocument(db, maya, id, "leo@example.com", "editor");

    await saveContent(db, leo, id, "<p>Second</p>", 1);
    await renameDocument(db, leo, id, "Better plan");
    expect(await getDocument(db, maya, id)).toMatchObject({
      title: "Better plan",
      content: "<p>Second</p>",
      updatedByName: "Leo Martins",
    });

    await expect(shareDocument(db, leo, id, "priya@example.com", "viewer")).rejects.toMatchObject({ status: 403 });
    await expect(removeShare(db, leo, id, priya)).rejects.toMatchObject({ status: 403 });
    await expect(deleteDocument(db, leo, id)).rejects.toMatchObject({ status: 403 });
  });

  it("changes a role instead of adding the person twice", async () => {
    await shareDocument(db, maya, id, "leo@example.com", "viewer");
    await shareDocument(db, maya, id, " LEO@example.com ", "editor");
    expect((await listShares(db, maya, id)).shares).toEqual([
      { user: { id: leo, name: "Leo Martins", email: "leo@example.com" }, role: "editor" },
    ]);
  });

  it("ends access when the owner removes someone or they leave", async () => {
    await shareDocument(db, maya, id, "leo@example.com", "editor");
    await shareDocument(db, maya, id, "priya@example.com", "viewer");

    await removeShare(db, maya, id, leo);
    await removeShare(db, priya, id, priya);

    await expect(getDocument(db, leo, id)).rejects.toMatchObject({ status: 404 });
    await expect(getDocument(db, priya, id)).rejects.toMatchObject({ status: 404 });
  });

  it("rejects sharing with an unknown email or with the owner", async () => {
    await expect(shareDocument(db, maya, id, "nobody@example.com", "viewer")).rejects.toMatchObject({
      code: "no_such_user",
    });
    await expect(shareDocument(db, maya, id, "maya@example.com", "viewer")).rejects.toMatchObject({ status: 400 });
  });

  it("deletes a shared document for everyone", async () => {
    await shareDocument(db, maya, id, "leo@example.com", "editor");
    await deleteDocument(db, maya, id);
    await expect(getDocument(db, maya, id)).rejects.toMatchObject({ status: 404 });
    await expect(getDocument(db, leo, id)).rejects.toMatchObject({ status: 404 });
  });
});

describe("saving", () => {
  it("rejects a save based on an old version and keeps the newer text", async () => {
    await shareDocument(db, maya, id, "leo@example.com", "editor");
    expect(await saveContent(db, leo, id, "<p>Leo's edit</p>", 1)).toEqual({ version: 2 });

    await expect(saveContent(db, maya, id, "<p>Maya's edit</p>", 1)).rejects.toMatchObject({
      status: 409,
      details: { updatedByName: "Leo Martins" },
    });
    expect(await getDocument(db, maya, id)).toMatchObject({ content: "<p>Leo's edit</p>", version: 2 });
  });

  it("lets only one of two simultaneous saves succeed", async () => {
    const results = await Promise.allSettled([
      saveContent(db, maya, id, "<p>A</p>", 1),
      saveContent(db, maya, id, "<p>B</p>", 1),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
  });

  it("removes scripts even when the API is called directly", async () => {
    await saveContent(db, maya, id, `<p onclick="x()">Hi</p><script>steal()</script>`, 1);
    expect((await getDocument(db, maya, id)).content).toBe("<p>Hi</p>");
  });

  it("doesn't treat a rename as a content change", async () => {
    await renameDocument(db, maya, id, "Renamed");
    await expect(saveContent(db, maya, id, "<p>Still fine</p>", 1)).resolves.toEqual({ version: 2 });
  });

  it("falls back to a default title and rejects very long ones", async () => {
    expect(await renameDocument(db, maya, id, "   ")).toEqual({ title: "Untitled document" });
    await expect(renameDocument(db, maya, id, "x".repeat(201))).rejects.toMatchObject({ status: 400 });
  });
});

describe("demo data", () => {
  it("doesn't bring back a deleted demo document after a restart", async () => {
    await deleteDocument(db, maya, "demo-launch-plan");
    await initialise(db);
    expect((await listDocuments(db, maya)).map((d) => d.id)).toEqual([id]);
  });
});
