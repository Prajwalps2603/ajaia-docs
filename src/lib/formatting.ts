import type { Editor } from "@tiptap/react";

/** An empty value means the page's own font. */
export const FONTS = [
  { label: "Literata", value: "" },
  { label: "Familjen Grotesk", value: '"Familjen Grotesk Variable", sans-serif' },
  { label: "Arial", value: "Arial, sans-serif" },
  { label: "Georgia", value: "Georgia, serif" },
  { label: "Times New Roman", value: '"Times New Roman", serif' },
  { label: "Courier New", value: '"Courier New", monospace' },
  { label: "Verdana", value: "Verdana, sans-serif" },
];

export const SIZES = [10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 72];

export const TEXT_COLORS: [string, string][] = [
  ["Black", "#000000"], ["Grey", "#6b7a75"], ["Red", "#c0392b"], ["Orange", "#d35400"],
  ["Green", "#1e7d4f"], ["Blue", "#1f5fbf"], ["Purple", "#6a3fc4"], ["Pink", "#c2297b"],
];

export const HIGHLIGHTS: [string, string][] = [
  ["Yellow", "#fff29a"], ["Lime", "#c8f2c2"], ["Sky", "#cfe8ff"], ["Rose", "#ffd6e7"],
  ["Lilac", "#e6dcff"], ["Peach", "#ffd9b8"],
];

export const clearFormatting = (editor: Editor) =>
  editor.chain().focus().unsetAllMarks().clearNodes().unsetTextAlign().run();
