import { describe, expect, it } from "vitest";
import { toMarkdown } from "@/lib/markdown";
import { createToken, readToken } from "@/lib/session-token";

describe("session tokens", () => {
  const token = createToken("u_leo", 2000, "secret");

  it("accepts a valid token", () => expect(readToken(token, "secret", 1000)).toBe("u_leo"));

  it.each([
    ["a changed user", token.replace("u_leo", "u_maya"), "secret", 1000],
    ["a changed expiry", token.replace("2000", "9000"), "secret", 1000],
    ["a different secret", token, "other", 1000],
    ["an expired token", token, "secret", 3000],
    ["nonsense", "abc", "secret", 1000],
    ["no token", undefined, "secret", 1000],
  ])("rejects %s", (_case, value, secret, now) => expect(readToken(value, secret, now)).toBeNull());
});

describe("toMarkdown", () => {
  it("exports the formatting the editor supports", () => {
    const html =
      "<h2>Plan</h2><p><strong>bold</strong> <em>italic</em> <u>under</u> <s>gone</s></p><ol><li><p>one</p></li><li><p>two</p></li></ol>";
    const markdown = toMarkdown(html);
    expect(markdown).toContain("## Plan");
    expect(markdown).toContain("**bold** _italic_ <u>under</u> ~~gone~~");
    expect(markdown).toMatch(/1\.\s+one\s+2\.\s+two/);
  });
});
