import TurndownService from "turndown";

const turndown = new TurndownService({
  headingStyle: "atx",
  bulletListMarker: "-",
  codeBlockStyle: "fenced",
  hr: "---",
});
// Markdown has no underline, so keep the tag. Most renderers accept it.
turndown.keep(["u"]);
turndown.addRule("strikethrough", {
  filter: ["s"],
  replacement: (content) => `~~${content}~~`,
});

export const toMarkdown = (html: string) => `${turndown.turndown(html)}\n`;
