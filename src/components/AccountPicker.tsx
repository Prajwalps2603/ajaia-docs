"use client";

import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { api } from "@/lib/api-client";
import { personColor } from "@/lib/people";
import type { Role, User } from "@/lib/types";
import { Avatar } from "./Avatar";

/** Each account's access to the shared demo document (see lib/seed.ts). */
const ACCESS: Record<string, { role: Role; text: string }> = {
  u_maya: { role: "owner", text: "Owns the launch plan" },
  u_leo: { role: "editor", text: "Can edit Maya's plan" },
  u_priya: { role: "viewer", text: "Can only view Maya's plan" },
};

export function AccountPicker({ users }: { users: User[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signIn(userId: string) {
    setBusy(true);
    setError("");
    try {
      await api("/api/session", { method: "POST", json: { userId } });
      router.replace("/");
      router.refresh();
    } catch (cause) {
      setError((cause as Error).message);
      setBusy(false);
    }
  }

  return (
    <>
      <ul className="accounts">
        {users.map((user) => {
          const access = ACCESS[user.id];
          return (
            <li key={user.id} style={{ "--person": personColor(user.name) } as CSSProperties}>
              <button className="folder" disabled={busy} onClick={() => signIn(user.id)}>
                <span className="folder-back" aria-hidden="true" />
                {access && (
                  <LaunchPlan
                    role={access.role}
                    others={users.filter((other) => other.id !== user.id)}
                  />
                )}
                <span className="folder-front">
                  <strong>{user.name}</strong>
                  <span>{access?.text}</span>
                  <small>{user.email}</small>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {error && <p className="error" role="alert">{error}</p>}
    </>
  );
}

/** The demo document as this person sees it. Decoration only. */
function LaunchPlan({ role, others }: { role: Role; others: User[] }) {
  return (
    <span className="folder-paper" aria-hidden="true">
      <span className="paper-title">Spring launch plan</span>
      {role === "owner" && (
        <span className="paper-note">
          Shared with {others.map((other) => <Avatar key={other.id} name={other.name} />)}
        </span>
      )}
      {role === "viewer" && (
        <span className="paper-note">
          <svg viewBox="0 0 24 24"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="2.5" /></svg>
          View only
        </span>
      )}
      {role === "editor" && (
        <span className="paper-note">
          <svg viewBox="0 0 24 24"><path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19z" /></svg>
          Can edit
        </span>
      )}
      <span className="paper-line" />
      <span className="paper-line short" />
    </span>
  );
}
