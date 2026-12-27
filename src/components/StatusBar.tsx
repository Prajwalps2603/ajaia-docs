"use client";

import { useEditorState, type Editor } from "@tiptap/react";

interface Props {
  editor: Editor;
  zoom: number;
  onZoom: (step: number) => void;
}

export function StatusBar({ editor, zoom, onZoom }: Props) {
  const { words, characters } = useEditorState({
    editor,
    selector: ({ editor }) => {
      const { doc } = editor.state;
      const text = doc.textBetween(0, doc.content.size, " ", " ");
      return { words: text.split(/\s+/).filter(Boolean).length, characters: doc.textContent.length };
    },
  });

  return (
    <footer className="statusbar">
      <span>
        {words} {words === 1 ? "word" : "words"} · {characters} {characters === 1 ? "character" : "characters"}
      </span>
      <span className="zoom">
        <button type="button" aria-label="Zoom out" onClick={() => onZoom(-10)}>−</button>
        <span>{zoom}%</span>
        <button type="button" aria-label="Zoom in" onClick={() => onZoom(10)}>+</button>
      </span>
    </footer>
  );
}
