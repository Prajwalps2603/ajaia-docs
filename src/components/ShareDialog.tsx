"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "@/lib/api-client";
import { DEMO_USERS } from "@/lib/seed";
import type { Role, Share, ShareRole, User } from "@/lib/types";
import { Avatar } from "./Avatar";

interface People {
  owner: User;
  shares: Share[];
}

interface Props {
  documentId: string;
  role: Role;
  user: User;
  onClose: () => void;
  /** Called after someone removes their own access. */
  onLeave: () => void;
}

export function ShareDialog({ documentId, role, user, onClose, onLeave }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [people, setPeople] = useState<People | null>(null);
  const [email, setEmail] = useState("");
  const [newRole, setNewRole] = useState<ShareRole>("editor");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const path = `/api/documents/${documentId}/shares`;
  const isOwner = role === "owner";

  useEffect(() => {
    dialog.current?.showModal();
    api<People>(path).then(setPeople, (cause: Error) => setError(cause.message));
  }, [path]);

  async function attempt(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (cause) {
      setError((cause as Error).message);
    }
    setBusy(false);
  }

  const grant = (toEmail: string, toRole: ShareRole) =>
    attempt(async () => {
      setPeople(await api<People>(path, { method: "PUT", json: { email: toEmail, role: toRole } }));
      setEmail("");
    });

  const remove = (target: User) =>
    attempt(async () => {
      await api(path, { method: "DELETE", json: { userId: target.id } });
      if (target.id === user.id) onLeave();
      else setPeople((now) => now && { ...now, shares: now.shares.filter((s) => s.user.id !== target.id) });
    });

  function submit(event: FormEvent) {
    event.preventDefault();
    void grant(email, newRole);
  }

  const added = new Set([people?.owner.id, ...(people?.shares.map((s) => s.user.id) ?? [])]);
  const suggestions = people ? DEMO_USERS.filter((known) => !added.has(known.id)) : [];

  return (
    <dialog ref={dialog} className="share" aria-labelledby="share-title" onClose={onClose}>
      <header>
        <h2 id="share-title">{isOwner ? "Share this document" : "People with access"}</h2>
        <button className="button quiet" onClick={() => dialog.current?.close()}>Done</button>
      </header>

      {isOwner && (
        <form onSubmit={submit}>
          <input
            type="email"
            required
            autoFocus
            list="known-people"
            placeholder="Email address"
            aria-label="Email address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <datalist id="known-people">
            {suggestions.map((known) => (
              <option key={known.id} value={known.email}>{known.name}</option>
            ))}
          </datalist>
          <RoleSelect label="Access for new person" value={newRole} onChange={setNewRole} />
          <button className="button primary" disabled={busy}>Share</button>
        </form>
      )}
      {isOwner && suggestions.length > 0 && (
        <p className="hint">Demo accounts you can add: {suggestions.map((s) => s.email).join(", ")}</p>
      )}
      {error && <p className="error" role="alert">{error}</p>}

      {people ? (
        <ul className="people">
          <Person user={people.owner} you={people.owner.id === user.id}>
            <span className="hint">Owner</span>
          </Person>
          {people.shares.map((share) => (
            <Person key={share.user.id} user={share.user} you={share.user.id === user.id}>
              {isOwner ? (
                <RoleSelect
                  label={`Access for ${share.user.name}`}
                  value={share.role}
                  disabled={busy}
                  onChange={(next) => grant(share.user.email, next)}
                />
              ) : (
                <span className="hint">{share.role === "editor" ? "Can edit" : "View only"}</span>
              )}
              {(isOwner || share.user.id === user.id) && (
                <button
                  className="button quiet"
                  disabled={busy}
                  aria-label={isOwner ? `Remove ${share.user.name}` : "Leave this document"}
                  onClick={() => remove(share.user)}
                >
                  {isOwner ? "Remove" : "Leave"}
                </button>
              )}
            </Person>
          ))}
        </ul>
      ) : (
        !error && <p className="hint">Loading…</p>
      )}
    </dialog>
  );
}

function Person({ user, you, children }: { user: User; you: boolean; children: React.ReactNode }) {
  return (
    <li>
      <Avatar name={user.name} />
      <span className="person">
        <strong>{user.name}{you && " (you)"}</strong>
        <small>{user.email}</small>
      </span>
      {children}
    </li>
  );
}

interface RoleSelectProps {
  label: string;
  value: ShareRole;
  disabled?: boolean;
  onChange: (role: ShareRole) => void;
}

function RoleSelect({ label, value, disabled, onChange }: RoleSelectProps) {
  return (
    <select
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value as ShareRole)}
    >
      <option value="editor">Can edit</option>
      <option value="viewer">View only</option>
    </select>
  );
}
