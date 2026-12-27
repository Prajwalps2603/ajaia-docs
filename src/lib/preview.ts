import type { PreviewLine } from "./types";

const MAX_LINES = 14;

const plainText = (html: string) =>
  html
    .replace(/<br\s*\/?>/g, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .trim();

/** The first few lines of a stored document, as plain text for a thumbnail. */
export function previewOf(content: string): PreviewLine[] {
  // Only the top is visible, so don't read all of a long document. The second
  // step drops a tag that the cut may have left unfinished.
  const start = content.slice(0, 4000).replace(/<[^>]*$/, "");
  const lines: PreviewLine[] = [];
  let inListItem = false;

  for (const block of start.split(/(?=<(?:h[1-3]|p|li|pre)\b)/)) {
    const tag = /^<(h[1-3]|p|li|pre)\b/.exec(block)?.[1];
    const text = plainText(block);
    if (tag === "li") inListItem = true;
    if (!text) continue; // for example the <li> in <li><p>text</p></li>

    lines.push({ kind: tag?.startsWith("h") ? "heading" : inListItem ? "item" : "text", text });
    inListItem = false;
    if (lines.length === MAX_LINES) break;
  }
  return lines;
}
