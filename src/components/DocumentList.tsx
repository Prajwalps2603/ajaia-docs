"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api-client";
import type { DocumentSummary } from "@/lib/types";
import { TimeAgo } from "./TimeAgo";

const ROLE_LABEL = { owner: "Owner", editor: "Can edit", viewer: "View only" };

function sharingNote(document: DocumentSummary) {
  if (document.role !== "owner") return `Owned by ${document.ownerName}`;
  if (document.sharedWith === 0) return "Private to you";
  return `Shared with ${document.sharedWith} ${document.sharedWith === 1 ? "person" : "people"}`;
}

interface Props {
  title: string;
  documents: DocumentSummary[];
  empty: string;
}

export function DocumentList({ title, documents, empty }: Props) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function remove(document: DocumentSummary) {
    const warning = document.sharedWith > 0 ? " Everyone it's shared with will lose access." : "";
    if (!window.confirm(`Delete "${document.title}"? This can't be undone.${warning}`)) return;
    setError("");
    try {
      await api(`/api/documents/${document.id}`, { method: "DELETE" });
    } catch (cause) {
      setError((cause as Error).message);
    }
    router.refresh();
  }

  return (
    <section className="documents" aria-label={title}>
      <h2>{title}</h2>
      {error && <p className="error" role="alert">{error}</p>}
      {documents.length === 0 ? (
        <p className="empty">{empty}</p>
      ) : (
        <ul>
          {documents.map((document) => (
            <li key={document.id}>
              <Link href={`/docs/${document.id}`}>
                <strong>{document.title}</strong>
                <small>
                  {sharingNote(document)} · Edited <TimeAgo date={document.updatedAt} /> by{" "}
                  {document.updatedByName}
                </small>
              </Link>
              {document.role === "owner" ? (
                <button
                  className="button quiet"
                  aria-label={`Delete ${document.title}`}
                  onClick={() => remove(document)}
                >
                  Delete
                </button>
              ) : (
                <span className={`badge ${document.role}`}>{ROLE_LABEL[document.role]}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
