"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import type { ReactNode } from "react";

type Level = 1 | 2 | 3;

interface ButtonProps {
  label: string;
  shortcut?: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}

function ToolButton({ label, shortcut, active, disabled, onClick, children }: ButtonProps) {
  return (
    <button
      type="button"
      title={shortcut ? `${label} (${shortcut})` : label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      // Keeps the text selection when the button is pressed.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function Toolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      style: ([1, 2, 3] as Level[]).find((level) => editor.isActive("heading", { level })) ?? 0,
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      underline: editor.isActive("underline"),
      strike: editor.isActive("strike"),
      bullets: editor.isActive("bulletList"),
      numbers: editor.isActive("orderedList"),
      quote: editor.isActive("blockquote"),
      link: editor.isActive("link"),
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
    }),
  });
  const run = () => editor.chain().focus();

  function setStyle(level: number) {
    if (level === 0) run().setParagraph().run();
    else run().setHeading({ level: level as Level }).run();
  }

  function editLink() {
    const current = editor.getAttributes("link").href as string | undefined;
    const answer = window.prompt("Link address. Leave empty to remove the link.", current ?? "https://");
    if (answer === null) return;
    const href = answer.trim();
    if (!href || href === "https://") {
      run().extendMarkRange("link").unsetLink().run();
      return;
    }
    const url = /^(https?:|mailto:)/i.test(href) ? href : `https://${href}`;
    if (editor.state.selection.empty && !current) {
      // Nothing is selected, so insert the address itself as the link text.
      run().insertContent({ type: "text", text: href, marks: [{ type: "link", attrs: { href: url } }] }).run();
    } else {
      run().extendMarkRange("link").setLink({ href: url }).run();
    }
  }

  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      <select
        aria-label="Text style"
        value={state.style}
        onChange={(event) => setStyle(Number(event.target.value))}
      >
        <option value={0}>Normal text</option>
        <option value={1}>Heading 1</option>
        <option value={2}>Heading 2</option>
        <option value={3}>Heading 3</option>
      </select>
      <span className="divider" />
      <ToolButton label="Bold" shortcut="Ctrl+B" active={state.bold} onClick={() => run().toggleBold().run()}>
        <b>B</b>
      </ToolButton>
      <ToolButton label="Italic" shortcut="Ctrl+I" active={state.italic} onClick={() => run().toggleItalic().run()}>
        <i>I</i>
      </ToolButton>
      <ToolButton label="Underline" shortcut="Ctrl+U" active={state.underline} onClick={() => run().toggleUnderline().run()}>
        <u>U</u>
      </ToolButton>
      <ToolButton label="Strikethrough" active={state.strike} onClick={() => run().toggleStrike().run()}>
        <s>S</s>
      </ToolButton>
      <ToolButton label="Link" active={state.link} onClick={editLink}>
        <Icon path="M9 15l6-6M10.5 6.5l1.8-1.8a4 4 0 0 1 5.7 5.7l-1.8 1.8M13.5 17.5l-1.8 1.8a4 4 0 0 1-5.7-5.7l1.8-1.8" />
      </ToolButton>
      <span className="divider" />
      <ToolButton label="Bulleted list" active={state.bullets} onClick={() => run().toggleBulletList().run()}>
        <Icon path="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
      </ToolButton>
      <ToolButton label="Numbered list" active={state.numbers} onClick={() => run().toggleOrderedList().run()}>
        <Icon path="M10 6h10M10 12h10M10 18h10M4 4.5L5.5 4v4M4 14.2c.3-1.6 2.8-1.4 2.6.1C6.5 15.4 4 16.5 4 17.8h2.7" />
      </ToolButton>
      <ToolButton label="Quote" active={state.quote} onClick={() => run().toggleBlockquote().run()}>
        <Icon path="M5 5v14M10 8h10M10 12h10M10 16h6" />
      </ToolButton>
      <span className="divider" />
      <ToolButton label="Undo" shortcut="Ctrl+Z" disabled={!state.canUndo} onClick={() => run().undo().run()}>
        <Icon path="M8 5L4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3" />
      </ToolButton>
      <ToolButton label="Redo" shortcut="Ctrl+Y" disabled={!state.canRedo} onClick={() => run().redo().run()}>
        <Icon path="M16 5l4 4-4 4M20 9H10a6 6 0 0 0 0 12h3" />
      </ToolButton>
    </div>
  );
}

function Icon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
