// Separate from import-file.ts so the browser can use these without also
// downloading the file parsers.
export const IMPORT_EXTENSIONS = [".txt", ".md", ".docx"];
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
