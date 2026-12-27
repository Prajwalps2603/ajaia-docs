import { describe, expect, it } from "vitest";
import { previewOf } from "@/lib/preview";

describe("previewOf", () => {
  it("lists headings, text and list items as plain text", () => {
    const html =
      "<h1>Plan</h1><p>Some <strong>bold</strong> &amp; &lt;b&gt;</p><ul><li><p>one</p></li><li>two</li></ul><p>after</p>";
    expect(previewOf(html)).toEqual([
      { kind: "heading", text: "Plan" },
      { kind: "text", text: "Some bold & <b>" },
      { kind: "item", text: "one" },
      { kind: "item", text: "two" },
      { kind: "text", text: "after" },
    ]);
  });

  it("handles empty and very long documents", () => {
    expect(previewOf("")).toEqual([]);
    expect(previewOf("<p></p>")).toEqual([]);
    const long = previewOf(`<p>${"word ".repeat(790)}</p><p><strong>${"x".repeat(100)}</strong></p>`);
    expect(long.every((line) => !/[<>]/.test(line.text))).toBe(true);
    expect(previewOf("<p>line</p>".repeat(100))).toHaveLength(14);
  });
});
