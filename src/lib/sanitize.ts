import sanitizeHtml from "sanitize-html";

/**
 * The only HTML a document may contain. It matches what the editor can
 * produce. Every write goes through here, whether it came from the editor or
 * from an imported file, because the API can be called without the editor.
 */
export function sanitizeDocument(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      "p", "h1", "h2", "h3", "strong", "em", "u", "s", "code", "pre",
      "ul", "ol", "li", "blockquote", "br", "hr", "a",
    ],
    allowedAttributes: { a: ["href"], ol: ["start"] },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    transformTags: {
      b: "strong",
      i: "em",
      del: "s",
      strike: "s",
      h4: "h3",
      h5: "h3",
      h6: "h3",
      // Tables aren't supported, so keep each cell's text on its own line.
      td: "p",
      th: "p",
    },
  }).trim();
}
