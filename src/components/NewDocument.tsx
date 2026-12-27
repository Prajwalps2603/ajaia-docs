"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api-client";
import { IMPORT_EXTENSIONS, MAX_IMPORT_BYTES } from "@/lib/import-limits";

/** The buttons that start a document. A file can also be dropped anywhere. */
export function NewDocument() {
  const router = useRouter();
  const picker = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"creating" | "importing" | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  const open = useCallback(
    async (kind: "creating" | "importing", request: () => Promise<{ id: string }>) => {
      setBusy(kind);
      setError("");
      try {
        const { id } = await request();
        router.push(`/docs/${id}`);
      } catch (cause) {
        setError((cause as Error).message);
        setBusy(null);
      }
    },
    [router],
  );

  const importFile = useCallback(
    (file: File) => {
      // Checked here for a quick answer. The server checks again.
      if (file.size > MAX_IMPORT_BYTES) {
        setError(`${file.name} is larger than 2 MB.`);
        return;
      }
      const body = new FormData();
      body.append("file", file);
      void open("importing", () => api("/api/documents/import", { method: "POST", body }));
    },
    [open],
  );

  // A file can be dropped anywhere on the page. Without this, missing the
  // import sheet would make the browser open the file instead.
  useEffect(() => {
    const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes("Files");
    const onDragOver = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setDragging(true);
    };
    const onDragLeave = (event: DragEvent) => {
      if (!event.relatedTarget) setDragging(false); // left the window
    };
    const onDrop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setDragging(false);
      const file = event.dataTransfer?.files[0];
      if (file) importFile(file);
    };
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [importFile]);

  return (
    <div className="start">
      <div className="start-buttons">
        <button
          className="start-button primary"
          disabled={busy !== null}
          onClick={() => open("creating", () => api("/api/documents", { method: "POST" }))}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          {busy === "creating" ? "Creating…" : "New document"}
        </button>
        <button
          className="start-button"
          data-dragging={dragging}
          disabled={busy !== null}
          onClick={() => picker.current?.click()}
          aria-describedby="import-help"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>
          {busy === "importing" ? "Importing…" : dragging ? "Drop it anywhere" : "Import a file"}
        </button>
      </div>
      <input
        ref={picker}
        type="file"
        hidden
        aria-label="File to import"
        accept={IMPORT_EXTENSIONS.join(",")}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = ""; // lets the same file be chosen again
          if (file) importFile(file);
        }}
      />
      <p className="start-help" id="import-help">
        Or drop a file anywhere on this page: .txt, .md or .docx, up to 2 MB. Images and table layout are left out.
      </p>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
