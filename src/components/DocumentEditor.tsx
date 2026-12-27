"use client";

import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { api, ApiError } from "@/lib/api-client";
import { Autosaver, type SaveResult, type SaveStatus } from "@/lib/autosave";
import { canEdit, type DocumentDetail, type User } from "@/lib/types";
import { Avatar } from "./Avatar";
import { ShareDialog } from "./ShareDialog";
import { Toolbar } from "./Toolbar";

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

export function DocumentEditor({ initial, user }: { initial: DocumentDetail; user: User }) {
  const router = useRouter();
  const path = `/api/documents/${initial.id}`;
  const [title, setTitle] = useState(initial.title);
  const [role, setRole] = useState(initial.role);
  const [status, setStatus] = useState<SaveStatus>({ state: "saved" });
  const [notice, setNotice] = useState("");
  const [sharing, setSharing] = useState(false);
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

  async function goHome(event: MouseEvent) {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return; // opening in a new tab
    event.preventDefault();
    // Finish saving first, so the list shows the latest title and time.
    await Promise.all([renaming.current, saver.current?.flush()]);
    if (saver.current && !saver.current.idle && status.state !== "denied") {
      if (!window.confirm("Your latest changes aren't saved. Leave anyway?")) return;
    }
    router.push("/");
  }

  async function exportMarkdown(event: MouseEvent) {
    event.preventDefault();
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
        <span className="status" role="status" data-state={status.state}>
          {canEdit(role) ? STATUS_TEXT[status.state] : "View only"}
        </span>
        <a className="button" href={`${path}/export`} onClick={exportMarkdown}>
          Export .md
        </a>
        <button className="button primary" onClick={() => setSharing(true)}>
          {role === "owner" ? "Share" : "People"}
        </button>
        <span title={`Signed in as ${user.name}`}><Avatar name={user.name} /></span>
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
      {editor && editable && <Toolbar editor={editor} />}

      <main className="canvas">
        {editor ? <EditorContent editor={editor} /> : <div className="page" aria-busy="true" />}
      </main>

      {notice && <div className="notice" role="status">{notice}</div>}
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
