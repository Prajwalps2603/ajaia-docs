"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { api } from "@/lib/api-client";
import { firstName, personColor } from "@/lib/people";
import type { ListedDocument } from "@/lib/types";
import { Avatar } from "./Avatar";
import { Popup } from "./Popup";
import { TimeAgo } from "./TimeAgo";

interface Props {
  title: string;
  documents: ListedDocument[];
  /** Shown when there are no documents. */
  empty: string;
}

export function DocumentList({ title, documents, empty }: Props) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<ListedDocument | null>(null);

  async function remove(document: ListedDocument) {
    setDeleting(null);
    setError("");
    try {
      await api(`/api/documents/${document.id}`, { method: "DELETE" });
    } catch (cause) {
      setError((cause as Error).message);
    }
    router.refresh();
  }

  return (
    <section aria-label={title}>
      <h2>{title}</h2>
      {error && <p className="error" role="alert">{error}</p>}
      {documents.length === 0 ? (
        <p className="empty">{empty}</p>
      ) : (
        <ul className="sheets">
          {documents.map((document) => (
            <DocumentSheet key={document.id} document={document} onDelete={() => setDeleting(document)} />
          ))}
        </ul>
      )}
      {deleting && (
        <Popup
          icon="trash"
          title="Delete this document?"
          confirmLabel="Delete"
          danger
          onConfirm={() => remove(deleting)}
          onCancel={() => setDeleting(null)}
        >
          <p>
            <strong>{deleting.title}</strong> will be deleted for good.
            {deleting.sharedWith.length > 0 && " Everyone it's shared with will lose access."}
          </p>
        </Popup>
      )}
    </section>
  );
}

function DocumentSheet({ document, onDelete }: { document: ListedDocument; onDelete: () => void }) {
  const owned = document.role === "owner";
  return (
    <li style={{ "--person": personColor(document.ownerName) } as CSSProperties}>
      <Link href={`/docs/${document.id}`}>
        <span className="sheet">
          <span className="tab">{owned ? "Yours" : `${firstName(document.ownerName)}'s`}</span>
          <span className="preview" aria-hidden="true">
            {document.preview.map((line, index) => (
              <span key={index} className={line.kind}>{line.text}</span>
            ))}
          </span>
        </span>
        <strong>{document.title}</strong>
        <small>
          Edited <TimeAgo date={document.updatedAt} /> by {firstName(document.updatedByName)}
        </small>
      </Link>
      <div className="sheet-foot">
        {owned ? (
          <>
            {document.sharedWith.length > 0 ? (
              <span className="avatars" title={`Shared with ${document.sharedWith.join(", ")}`}>
                {document.sharedWith.map((name) => <Avatar key={name} name={name} />)}
                <span className="visually-hidden">Shared with {document.sharedWith.join(", ")}</span>
              </span>
            ) : (
              <small>Only you</small>
            )}
            <button className="trash" aria-label={`Delete ${document.title}`} title="Delete" onClick={onDelete}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10.5 11v5M13.5 11v5" />
              </svg>
            </button>
          </>
        ) : (
          <span className={`badge ${document.role}`}>
            {document.role === "editor" ? "Can edit" : "View only"}
          </span>
        )}
      </div>
    </li>
  );
}
