"use client";

import TextAlign from "@tiptap/extension-text-align";
import { BackgroundColor, Color, FontFamily, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { api, ApiError } from "@/lib/api-client";
import { Autosaver, type SaveResult, type SaveStatus } from "@/lib/autosave";
import { clearFormatting } from "@/lib/formatting";
import { firstName, personColor } from "@/lib/people";
import { canEdit, type DocumentDetail, type User } from "@/lib/types";
import { Avatar } from "./Avatar";
import { Icon } from "./Icon";
import { MenuBar, type Menu } from "./MenuBar";
import { Popup } from "./Popup";
import { ShareDialog } from "./ShareDialog";
import { StatusBar } from "./StatusBar";
import { Toolbar } from "./Toolbar";
import { useLinkPopup } from "./useLinkPopup";

/** How often an open document checks for other people's changes. */
const POLL_INTERVAL = 4000;

const STATUS_TEXT: Record<SaveStatus["state"], string> = {
  saved: "Saved",
  unsaved: "Unsaved changes",
  saving: "Saving…",
  retrying: "Not saved. Retrying…",
  conflict: "Not saved",
  denied: "Not saved",
};

const STATUS_ICON: Record<SaveStatus["state"] | "view", string> = {
  saved: "M6 12.5l4 4 8-9",
  unsaved: "M12 12h.01",
  saving: "M12 5a7 7 0 1 1-7 7",
  retrying: "M12 5a7 7 0 1 1-7 7",
  conflict: "M12 6v7M12 17.5h.01",
  denied: "M12 6v7M12 17.5h.01",
  view: "M3 12s3.3-6 9-6 9 6 9 6-3.3 6-9 6-9-6-9-6zM12 12h.01",
};

export function DocumentEditor({ initial, user }: { initial: DocumentDetail; user: User }) {
  const router = useRouter();
  const path = `/api/documents/${initial.id}`;
  const [title, setTitle] = useState(initial.title);
  const [role, setRole] = useState(initial.role);
  const [status, setStatus] = useState<SaveStatus>({ state: "saved" });
  const [notice, setNotice] = useState("");
  const [sharing, setSharing] = useState(false);
  // Where to go if the person chooses to leave with unsaved changes.
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  const [zoom, setZoom] = useState(100);
  const savedTitle = useRef(initial.title);
  const editingTitle = useRef(false);
  const renaming = useRef<Promise<void>>(Promise.resolve());
  const saver = useRef<Autosaver | null>(null);
  const editable = canEdit(role) && status.state !== "denied";

  const editor = useEditor({
    immediatelyRender: false, // the page is rendered on the server first
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: false, protocols: ["http", "https", "mailto"] },
      }),
      Placeholder.configure({ placeholder: "Start writing…" }),
      TextStyle,
      Color,
      BackgroundColor,
      FontFamily,
      FontSize,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    content: initial.content,
    editable: canEdit(initial.role),
    editorProps: { attributes: { class: "page", role: "textbox", "aria-label": "Document content", "aria-multiline": "true" } },
    onUpdate: () => saver.current?.changed(),
  });

  useEffect(() => {
    editor?.setEditable(editable, false);
  }, [editor, editable]);

  // Create the autosaver once the editor exists.
  useEffect(() => {
    if (!editor) return;
    const instance = new Autosaver({
      version: initial.version,
      read: () => editor.getHTML(),
      onStatus: setStatus,
      send: async (content, baseVersion): Promise<SaveResult> => {
        try {
          const saved = await api<{ version: number }>(path, { method: "PATCH", json: { content, baseVersion } });
          return { ok: true, version: saved.version };
        } catch (cause) {
          const { status, message } = cause as ApiError;
          if (status === 409) return { ok: false, reason: "conflict", message };
          if (status >= 400 && status < 500) return { ok: false, reason: "denied", message };
          return { ok: false, reason: "failed", message };
        }
      },
    });
    saver.current = instance;
    return () => {
      void instance.flush();
      instance.dispose();
    };
  }, [editor, initial.version, path]);

  const takeServerCopy = useCallback(
    (latest: DocumentDetail) => {
      if (!editor) return;
      const { from, to } = editor.state.selection;
      editor.commands.setContent(latest.content, { emitUpdate: false });
      const end = editor.state.doc.content.size;
      editor.commands.setTextSelection({ from: Math.min(from, end), to: Math.min(to, end) });
      saver.current?.reset(latest.version);
    },
    [editor],
  );

  // Pick up other people's changes, but never on top of unsaved local edits.
  useEffect(() => {
    if (!editor) return;
    let cancelled = false;

    async function poll() {
      const current = saver.current;
      if (document.hidden || !current?.idle) return;
      try {
        const latest = await api<DocumentDetail>(`${path}?since=${current.currentVersion}`);
        if (cancelled) return;
        setRole(latest.role);
        if (!editingTitle.current) {
          savedTitle.current = latest.title;
          setTitle(latest.title);
        }
        if (latest.version > current.currentVersion && current.idle) {
          takeServerCopy(latest);
          setNotice(`Updated with changes from ${latest.updatedByName}.`);
        }
      } catch (cause) {
        const { status, message } = cause as ApiError;
        if (!cancelled && (status === 401 || status === 404)) setStatus({ state: "denied", message });
      }
    }

    const timer = setInterval(poll, POLL_INTERVAL);
    window.addEventListener("focus", poll);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener("focus", poll);
    };
  }, [editor, path, takeServerCopy]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  // Save on Ctrl+S and when the tab is hidden, and warn before losing edits.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void saver.current?.flush();
      }
    };
    const onHidden = () => {
      if (document.hidden) void saver.current?.flush();
    };
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (saver.current && !saver.current.idle) event.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, []);

  useEffect(() => {
    document.title = `${title || "Untitled document"} · Ajaia Docs`;
  }, [title]);

  function rename() {
    editingTitle.current = false;
    if (title.trim() === savedTitle.current) {
      setTitle(savedTitle.current);
      return;
    }
    renaming.current = api<{ title: string }>(path, { method: "PATCH", json: { title } }).then(
      (saved) => {
        savedTitle.current = saved.title;
        setTitle(saved.title);
      },
      (cause: Error) => {
        setTitle(savedTitle.current);
        setNotice(`Couldn't rename: ${cause.message}`);
      },
    );
  }

  async function leave(go: () => void) {
    // Finish saving first, so the list shows the latest title and time.
    await Promise.all([renaming.current, saver.current?.flush()]);
    if (saver.current && !saver.current.idle && status.state !== "denied") setLeaving(() => go);
    else go();
  }

  function goHome(event: MouseEvent) {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return; // opening in a new tab
    event.preventDefault();
    void leave(() => router.push("/"));
  }

  function newDocument() {
    void leave(async () => {
      try {
        const { id } = await api<{ id: string }>("/api/documents", { method: "POST" });
        router.push(`/docs/${id}`);
      } catch (cause) {
        setNotice((cause as Error).message);
      }
    });
  }

  async function exportMarkdown() {
    // The server exports the saved copy, so save first.
    await saver.current?.flush();
    if (saver.current?.idle) window.location.assign(`${path}/export`);
    else setNotice("Your latest changes aren't saved yet, so there's nothing up to date to export.");
  }

  async function resolveConflict(keep: "mine" | "theirs") {
    try {
      const latest = await api<DocumentDetail>(path);
      if (keep === "theirs") takeServerCopy(latest);
      else await saver.current?.overwrite(latest.version);
    } catch (cause) {
      setNotice((cause as Error).message);
    }
  }

  const { openLink, linkPopup } = useLinkPopup(editor);
  const changeZoom = (step: number) => setZoom((now) => Math.min(200, Math.max(50, now + step)));
  const run = () => editor!.chain().focus();
  const today = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  const menus: Menu[] = [
    {
      label: "File",
      items: [
        { label: "New document", onSelect: newDocument },
        { label: "Export as Markdown", onSelect: exportMarkdown },
        { label: "Print", shortcut: "Ctrl+P", onSelect: () => window.print() },
        "line",
        { label: role === "owner" ? "Share…" : "People with access…", onSelect: () => setSharing(true) },
      ],
    },
    // Only people who can change the document get the menus that change it.
    ...(editor && editable
      ? [
          {
            label: "Edit",
            items: [
              { label: "Undo", shortcut: "Ctrl+Z", onSelect: () => run().undo().run() },
              { label: "Redo", shortcut: "Ctrl+Y", onSelect: () => run().redo().run() },
              "line" as const,
              { label: "Select all", shortcut: "Ctrl+A", onSelect: () => run().selectAll().run() },
              { label: "Clear formatting", onSelect: () => clearFormatting(editor) },
            ],
          },
          {
            label: "Insert",
            items: [
              { label: "Link…", onSelect: openLink },
              { label: "Divider line", onSelect: () => run().setHorizontalRule().run() },
              { label: "Quote", onSelect: () => run().toggleBlockquote().run() },
              { label: "Code block", onSelect: () => run().toggleCodeBlock().run() },
              { label: "Today's date", onSelect: () => run().insertContent(today()).run() },
            ],
          },
        ]
      : []),
    {
      label: "View",
      items: [
        { label: "Zoom in", onSelect: () => changeZoom(10) },
        { label: "Zoom out", onSelect: () => changeZoom(-10) },
        { label: "Actual size", onSelect: () => setZoom(100) },
      ],
    },
  ];

  return (
    <div className="workspace">
      <header className="topbar">
        <Link href="/" onClick={goHome} className="back">← Documents</Link>
        {editable ? (
          <input
            className="title"
            aria-label="Document title"
            value={title}
            maxLength={200}
            onFocus={(event) => {
              editingTitle.current = true;
              event.target.select();
            }}
            onChange={(event) => setTitle(event.target.value)}
            onBlur={rename}
            onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
          />
        ) : (
          <h1 className="title">{title}</h1>
        )}
        <div className="doc-actions">
          <span className="status" role="status" data-state={canEdit(role) ? status.state : "view"}>
            <span className="status-icon"><Icon path={STATUS_ICON[canEdit(role) ? status.state : "view"]} /></span>
            {canEdit(role) ? STATUS_TEXT[status.state] : "View only"}
          </span>
          <a className="doc-action" href={`${path}/export`} title="Export as Markdown" onClick={(event) => { event.preventDefault(); void exportMarkdown(); }}>
            <Icon path="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14" />
            <span className="action-label">Export .md</span>
          </a>
          <button className="doc-action share-action" onClick={() => setSharing(true)}>
            <Icon path="M15 20v-1.5A3.5 3.5 0 0 0 11.5 15h-5A3.5 3.5 0 0 0 3 18.5V20M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19 8v6M22 11h-6" />
            {role === "owner" ? "Share" : "People"}
          </button>
          <span className="whoami" title={`Signed in as ${user.name}`}><Avatar name={user.name} /></span>
        </div>
      </header>

      {status.state === "conflict" && (
        <div className="banner" role="alert">
          <span>{status.message} Your edits here haven&apos;t been saved.</span>
          <button className="button" onClick={() => resolveConflict("theirs")}>Use their version</button>
          <button className="button" onClick={() => resolveConflict("mine")}>Replace it with mine</button>
        </div>
      )}
      {status.state === "denied" && (
        <div className="banner" role="alert">
          <span>{status.message} You can still copy text from this page.</span>
        </div>
      )}
      <div className="controls">
        <MenuBar menus={menus} />
        {editor && editable && <Toolbar editor={editor} onLink={openLink} />}
      </div>

      <main className="canvas" style={{ "--person": personColor(initial.ownerName) } as CSSProperties}>
        <div style={{ zoom: zoom / 100 }}>
          <div className="page-tab">
            {role === "owner" ? "Your document" : `${firstName(initial.ownerName)}'s document`}
          </div>
          {editor ? <EditorContent editor={editor} /> : <div className="page" aria-busy="true" />}
        </div>
      </main>
      {editor && <StatusBar editor={editor} zoom={zoom} onZoom={changeZoom} />}

      {linkPopup}
      {notice && <div className="notice" role="status">{notice}</div>}
      {leaving && (
        <Popup
          icon="warning"
          title="Leave without saving?"
          confirmLabel="Leave anyway"
          danger
          onConfirm={() => {
            setLeaving(null);
            leaving();
          }}
          onCancel={() => setLeaving(null)}
        >
          <p>Your latest changes aren&apos;t saved yet. If you leave now, they may be lost.</p>
        </Popup>
      )}
      {sharing && (
        <ShareDialog
          documentId={initial.id}
          role={role}
          user={user}
          onClose={() => setSharing(false)}
          onLeave={() => router.push("/")}
        />
      )}
    </div>
  );
}
