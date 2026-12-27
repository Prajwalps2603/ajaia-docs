"use client";

import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { Popup } from "./Popup";

/** The "add or edit a link" popup, opened from the toolbar or the Insert menu. */
export function useLinkPopup(editor: Editor | null) {
  // The address being typed while the popup is open, otherwise null.
  const [address, setAddress] = useState<string | null>(null);

  function openLink() {
    setAddress(editor?.getAttributes("link").href ?? "https://");
  }

  function save(editor: Editor, typed: string) {
    setAddress(null);
    const run = () => editor.chain().focus();
    const current = editor.getAttributes("link").href as string | undefined;
    const href = typed.trim();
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

  const editing = editor?.isActive("link");
  const linkPopup = editor && address !== null && (
    <Popup
      icon="link"
      title={editing ? "Edit link" : "Add a link"}
      confirmLabel="Save link"
      onConfirm={() => save(editor, address)}
      onCancel={() => setAddress(null)}
    >
      <p>{editing ? "Leave it empty to remove the link." : "Type or paste a web address."}</p>
      <input
        aria-label="Link address"
        inputMode="url"
        value={address}
        onFocus={(event) => event.target.select()}
        onChange={(event) => setAddress(event.target.value)}
      />
    </Popup>
  );

  return { openLink, linkPopup };
}
