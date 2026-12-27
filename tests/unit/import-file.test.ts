import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { describe, expect, it } from "vitest";
import { importFile } from "@/lib/import-file";

const bytes = (text: string) => new TextEncoder().encode(text);

describe("importFile", () => {
  it("keeps paragraphs and line breaks from text files, and escapes HTML", async () => {
    expect(await importFile("Weekly notes.txt", bytes("Line one\r\nline two\r\n\r\n<b>Not bold</b> & done"))).toEqual({
      title: "Weekly notes",
      content: "<p>Line one<br />line two</p><p>&lt;b&gt;Not bold&lt;/b&gt; &amp; done</p>",
    });
  });

  it("converts Markdown formatting and drops unsafe HTML", async () => {
    const source = "# Title\n\n**bold** and *italic*\n\n- one\n- two\n\n[x](javascript:alert(1))\n\n<script>alert(1)</script>";
    const { content } = await importFile("a.md", bytes(source));
    expect(content).toContain("<h1>Title</h1>");
    expect(content).toContain("<strong>bold</strong> and <em>italic</em>");
    expect(content).toMatch(/<ul>\s*<li>one<\/li>\s*<li>two<\/li>\s*<\/ul>/);
    expect(content).not.toMatch(/script|alert\(1\)<|javascript/);
  });

  it("keeps the state of Markdown tasks", async () => {
    const { content } = await importFile("tasks.md", bytes("- [x] done\n- [ ] open"));
    expect(content).toContain("☑ done");
    expect(content).toContain("☐ open");
  });

  it("converts headings, bold, italic and underline from a real .docx file", async () => {
    const file = await Packer.toBuffer(
      new Document({
        sections: [{
          children: [
            new Paragraph({ text: "Report", heading: HeadingLevel.TITLE }),
            new Paragraph({ text: "Findings", heading: HeadingLevel.HEADING_2 }),
            new Paragraph({
              children: [
                new TextRun({ text: "bold", bold: true }),
                new TextRun({ text: "italic", italics: true }),
                new TextRun({ text: "underlined", underline: {} }),
              ],
            }),
            new Paragraph({ text: "item", bullet: { level: 0 } }),
          ],
        }],
      }),
    );
    const { title, content } = await importFile("Q3 Report.DOCX", new Uint8Array(file));
    expect(title).toBe("Q3 Report");
    expect(content).toBe(
      "<h1>Report</h1><h2>Findings</h2><p><strong>bold</strong><em>italic</em><u>underlined</u></p><ul><li>item</li></ul>",
    );
  });

  it.each([
    ["an unsupported type", "photo.png", bytes("x"), 415],
    ["a file with no extension", "README", bytes("x"), 415],
    ["an empty file", "a.txt", bytes(""), 400],
    ["only whitespace", "a.txt", bytes("  \n\n "), 400],
    ["binary data named .txt", "a.txt", new Uint8Array([0x89, 0x50, 0xff, 0x00]), 400],
    ["a damaged .docx", "a.docx", bytes("not a zip"), 400],
    ["a file over the limit", "a.txt", new Uint8Array(2 * 1024 * 1024 + 1).fill(97), 413],
  ])("rejects %s", async (_case, name, data, status) => {
    await expect(importFile(name, data)).rejects.toMatchObject({ status });
  });
});
