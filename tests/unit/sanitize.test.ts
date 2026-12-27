import { describe, expect, it } from "vitest";
import { sanitizeDocument } from "@/lib/sanitize";

describe("text styles", () => {
  it("keeps what the toolbar sets", () => {
    const html = sanitizeDocument(
      '<p style="text-align: center"><span style="color: #c0392b; background-color: rgb(255, 242, 154); font-family: &quot;Times New Roman&quot;, serif; font-size: 24px">x</span></p>',
    );
    expect(html).toContain("text-align:center");
    expect(html).toContain("color:#c0392b");
    expect(html).toContain("background-color:rgb(255, 242, 154)");
    expect(html).toContain("Times New Roman");
    expect(html).toContain("font-size:24px");
  });

  it("drops styles that could load something, cover the page or run code", () => {
    const html = sanitizeDocument(
      '<p style="position: fixed; background-image: url(https://example.com/a)"><span style="color: expression(alert(1)); font-size: 900px; font-family: url(x)">y</span></p>',
    );
    expect(html).not.toMatch(/position|url|expression|900px/);
    expect(html).toContain("y");
  });
});
