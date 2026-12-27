"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { api } from "@/lib/api-client";
import { IMPORT_EXTENSIONS, MAX_IMPORT_BYTES } from "@/lib/import-limits";

export function NewDocument() {
  const router = useRouter();
  const picker = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"creating" | "importing" | null>(null);
  const [error, setError] = useState("");

  async function open(kind: "creating" | "importing", request: () => Promise<{ id: string }>) {
    setBusy(kind);
    setError("");
    try {
      const { id } = await request();
      router.push(`/docs/${id}`);
    } catch (cause) {
      setError((cause as Error).message);
      setBusy(null);
    }
  }

  const create = () => open("creating", () => api("/api/documents", { method: "POST" }));

  function importFile(file: File) {
    // Checked here for a quick answer. The server checks again.
    if (file.size > MAX_IMPORT_BYTES) {
      setError(`${file.name} is larger than 2 MB.`);
      return;
    }
    const body = new FormData();
    body.append("file", file);
    void open("importing", () => api("/api/documents/import", { method: "POST", body }));
  }

  return (
    <section className="new-document" aria-label="Create a document">
      <button className="button primary" disabled={busy !== null} onClick={create}>
        {busy === "creating" ? "Creating…" : "New document"}
      </button>
      <button className="button" disabled={busy !== null} onClick={() => picker.current?.click()}>
        {busy === "importing" ? "Importing…" : "Import a file"}
      </button>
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
      <span className="hint">
        Imports .txt, .md and .docx files up to 2 MB. Images and table layout are left out.
      </span>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
