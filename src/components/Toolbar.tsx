"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import type { ReactNode } from "react";
import { clearFormatting, FONTS, HIGHLIGHTS, SIZES, TEXT_COLORS } from "@/lib/formatting";
import { Dropdown } from "./Dropdown";
import { Icon } from "./Icon";

type Level = 1 | 2 | 3;

const ALIGNMENTS = [
  { value: "left", label: "Align left", key: "L", path: "M4 6h16M4 10h10M4 14h16M4 18h10" },
  { value: "center", label: "Align centre", key: "E", path: "M4 6h16M7 10h10M4 14h16M7 18h10" },
  { value: "right", label: "Align right", key: "R", path: "M4 6h16M10 10h10M4 14h16M10 18h10" },
  { value: "justify", label: "Justify", key: "J", path: "M4 6h16M4 10h16M4 14h16M4 18h16" },
];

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
      className="tool"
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

interface PaletteProps {
  label: string;
  icon: string;
  current: string;
  colors: [name: string, value: string][];
  noneLabel: string;
  onPick: (color: string | null) => void;
}

function Palette({ label, icon, current, colors, noneLabel, onPick }: PaletteProps) {
  return (
    <Dropdown
      label={label}
      buttonClass="tool palette"
      trigger={
        <>
          <Icon path={icon} />
          <span className="swatch-bar" style={{ background: current || "var(--line)" }} />
        </>
      }
    >
      <div className="swatches">
        {colors.map(([name, value]) => (
          <button key={value} type="button" title={name} aria-label={name} style={{ background: value }} onClick={() => onPick(value)} />
        ))}
      </div>
      <button type="button" className="dropdown-item" onClick={() => onPick(null)}>{noneLabel}</button>
    </Dropdown>
  );
}

/** The size the text at the cursor is drawn at, for text with no size of its own. */
function drawnSize(editor: Editor) {
  if (!editor.isInitialized) return 17;
  const { node } = editor.view.domAtPos(editor.state.selection.from);
  const element = node instanceof Element ? node : node.parentElement;
  return element ? Math.round(parseFloat(getComputedStyle(element).fontSize)) : 17;
}

export function Toolbar({ editor, onLink }: { editor: Editor; onLink: () => void }) {
  const state = useEditorState({
    editor,
    selector: ({ editor }) => {
      const text = editor.getAttributes("textStyle");
      return {
        style: ([1, 2, 3] as Level[]).find((level) => editor.isActive("heading", { level })) ?? 0,
        font: (text.fontFamily as string | undefined) ?? "",
        size: text.fontSize ? parseFloat(text.fontSize) : drawnSize(editor),
        color: (text.color as string | undefined) ?? "",
        highlight: (text.backgroundColor as string | undefined) ?? "",
        bold: editor.isActive("bold"),
        italic: editor.isActive("italic"),
        underline: editor.isActive("underline"),
        strike: editor.isActive("strike"),
        link: editor.isActive("link"),
        align: ["center", "right", "justify"].find((value) => editor.isActive({ textAlign: value })) ?? "left",
        bullets: editor.isActive("bulletList"),
        numbers: editor.isActive("orderedList"),
        quote: editor.isActive("blockquote"),
        canIndent: editor.can().sinkListItem("listItem"),
        canOutdent: editor.can().liftListItem("listItem"),
        canUndo: editor.can().undo(),
        canRedo: editor.can().redo(),
      };
    },
  });
  const run = () => editor.chain().focus();
  const font = FONTS.find((known) => known.value.replace(/["']/g, "") === state.font.replace(/["']/g, ""));
  const bigger = SIZES.find((size) => size > state.size);
  const smaller = SIZES.filter((size) => size < state.size).pop();

  function setStyle(level: number) {
    if (level === 0) run().setParagraph().run();
    else run().setHeading({ level: level as Level }).run();
  }

  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      <ToolButton label="Undo" shortcut="Ctrl+Z" disabled={!state.canUndo} onClick={() => run().undo().run()}>
        <Icon path="M8 5L4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3" />
      </ToolButton>
      <ToolButton label="Redo" shortcut="Ctrl+Y" disabled={!state.canRedo} onClick={() => run().redo().run()}>
        <Icon path="M16 5l4 4-4 4M20 9H10a6 6 0 0 0 0 12h3" />
      </ToolButton>
      <span className="divider" />
      <select aria-label="Text style" value={state.style} onChange={(event) => setStyle(Number(event.target.value))}>
        <option value={0}>Normal text</option>
        <option value={1}>Heading 1</option>
        <option value={2}>Heading 2</option>
        <option value={3}>Heading 3</option>
      </select>
      <select
        aria-label="Font"
        value={font?.value ?? ""}
        onChange={(event) => {
          if (event.target.value) run().setFontFamily(event.target.value).run();
          else run().unsetFontFamily().run();
        }}
      >
        {FONTS.map((known) => (
          <option key={known.label} value={known.value}>{known.label}</option>
        ))}
      </select>
      <span className="stepper">
        <ToolButton label="Smaller text" disabled={!smaller} onClick={() => run().setFontSize(`${smaller}px`).run()}>−</ToolButton>
        <span className="size" title="Text size">{state.size}</span>
        <ToolButton label="Bigger text" disabled={!bigger} onClick={() => run().setFontSize(`${bigger}px`).run()}>+</ToolButton>
      </span>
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
      <Palette
        label="Text colour"
        icon="M6 16L12 3l6 13M8.3 11h7.4"
        current={state.color}
        colors={TEXT_COLORS}
        noneLabel="Default colour"
        onPick={(color) => (color ? run().setColor(color).run() : run().unsetColor().run())}
      />
      <Palette
        label="Highlight"
        icon="M9 11l6-6 4 4-6 6H9zM9 15l-3 2"
        current={state.highlight}
        colors={HIGHLIGHTS}
        noneLabel="No highlight"
        onPick={(color) => (color ? run().setBackgroundColor(color).run() : run().unsetBackgroundColor().run())}
      />
      <ToolButton label="Link" active={state.link} onClick={onLink}>
        <Icon path="M9 15l6-6M10.5 6.5l1.8-1.8a4 4 0 0 1 5.7 5.7l-1.8 1.8M13.5 17.5l-1.8 1.8a4 4 0 0 1-5.7-5.7l1.8-1.8" />
      </ToolButton>
      <span className="divider" />
      {ALIGNMENTS.map(({ value, label, key, path }) => (
        <ToolButton key={value} label={label} shortcut={`Ctrl+Shift+${key}`} active={state.align === value} onClick={() => run().setTextAlign(value).run()}>
          <Icon path={path} />
        </ToolButton>
      ))}
      <span className="divider" />
      <ToolButton label="Bulleted list" active={state.bullets} onClick={() => run().toggleBulletList().run()}>
        <Icon path="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
      </ToolButton>
      <ToolButton label="Numbered list" active={state.numbers} onClick={() => run().toggleOrderedList().run()}>
        <Icon path="M10 6h10M10 12h10M10 18h10M4 4.5L5.5 4v4M4 14.2c.3-1.6 2.8-1.4 2.6.1C6.5 15.4 4 16.5 4 17.8h2.7" />
      </ToolButton>
      <ToolButton label="Decrease list indent" shortcut="Shift+Tab" disabled={!state.canOutdent} onClick={() => run().liftListItem("listItem").run()}>
        <Icon path="M4 5h16M11 10h9M11 14h9M4 19h16M7 9l-3 3 3 3" />
      </ToolButton>
      <ToolButton label="Increase list indent" shortcut="Tab" disabled={!state.canIndent} onClick={() => run().sinkListItem("listItem").run()}>
        <Icon path="M4 5h16M11 10h9M11 14h9M4 19h16M4 9l3 3-3 3" />
      </ToolButton>
      <span className="divider" />
      <ToolButton label="Quote" active={state.quote} onClick={() => run().toggleBlockquote().run()}>
        <Icon path="M5 5v14M10 8h10M10 12h10M10 16h6" />
      </ToolButton>
      <ToolButton label="Clear formatting" onClick={() => clearFormatting(editor)}>
        <Icon path="M7 5h11M13 5l-3 12M6 19h7M15 14l5 5M20 14l-5 5" />
      </ToolButton>
    </div>
  );
}
