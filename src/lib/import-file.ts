import mammoth from "mammoth";
import { Marked } from "marked";
import { AppError, invalid } from "./errors";
import { IMPORT_EXTENSIONS, MAX_IMPORT_BYTES } from "./import-limits";
import { sanitizeDocument } from "./sanitize";

const markdown = new Marked({
  gfm: true,
  // The editor has no checkbox, so keep a task's state as a character.
  renderer: { checkbox: ({ checked }) => (checked ? "☑ " : "☐ ") },
});

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function decodeText(bytes: Uint8Array): string {
  // Windows Notepad can save as UTF-16, which starts with one of these marks.
  const encoding =
    bytes[0] === 0xff && bytes[1] === 0xfe ? "utf-16le"
    : bytes[0] === 0xfe && bytes[1] === 0xff ? "utf-16be"
    : "utf-8";
  try {
    const text = new TextDecoder(encoding, { fatal: true }).decode(bytes);
    if (text.includes("\0")) throw new Error("binary data");
    return text.replace(/\r\n?/g, "\n");
  } catch {
    throw invalid("This doesn't look like a text file. Save it as UTF-8 and try again.");
  }
}

function textToHtml(text: string): string {
  return text
    .split(/\n{2,}/)
    .filter((block) => block.trim())
    .map((block) => `<p>${escapeHtml(block.replace(/^\n+|\n+$/g, "")).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

async function docxToHtml(bytes: Uint8Array): Promise<string> {
  try {
    const { value } = await mammoth.convertToHtml(
      { buffer: Buffer.from(bytes) },
      // Mammoth ignores underlines unless told otherwise.
      { styleMap: ["u => u", "p[style-name='Title'] => h1:fresh"] },
    );
    return value;
  } catch {
    throw invalid("This .docx file couldn't be read. It may be damaged or password-protected.");
  }
}

/** Turns an uploaded file into a title and safe document HTML. */
export async function importFile(name: string, bytes: Uint8Array) {
  const dot = name.lastIndexOf(".");
  const extension = dot === -1 ? "" : name.slice(dot).toLowerCase();

  if (!IMPORT_EXTENSIONS.includes(extension)) {
    throw new AppError(415, "unsupported_file", `Only ${IMPORT_EXTENSIONS.join(", ")} files can be imported.`);
  }
  if (bytes.length === 0) throw invalid("This file is empty.");
  if (bytes.length > MAX_IMPORT_BYTES) {
    throw new AppError(413, "too_large", "Files can be up to 2 MB.");
  }

  const html =
    extension === ".docx" ? await docxToHtml(bytes)
    : extension === ".txt" ? textToHtml(decodeText(bytes))
    : await markdown.parse(decodeText(bytes));

  const content = sanitizeDocument(html);
  if (!content) throw invalid("No text was found in this file.");
  return { title: name.slice(0, dot).trim().slice(0, 200), content };
}
