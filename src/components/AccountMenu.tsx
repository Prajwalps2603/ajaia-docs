"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";
import { api } from "@/lib/api-client";
import { firstName, personColor } from "@/lib/people";
import { DEMO_USERS } from "@/lib/seed";
import type { User } from "@/lib/types";
import { Avatar } from "./Avatar";

/**
 * Shows who you are, and switches to another demo account in one click. Only
 * your own circle is open. Pointing at another one never changes the layout.
 */
export function AccountMenu({ user }: { user: User }) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // The page now shows the account that was asked for.
  useEffect(() => setPending(null), [user.id]);

  // The highlight moves as soon as you click, without waiting for the server.
  const shownId = pending ?? user.id;

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      router.refresh();
    } catch (cause) {
      setPending(null);
      setError((cause as Error).message);
    }
    setBusy(false);
  }

  function switchTo(userId: string) {
    setPending(userId);
    void run(() => api("/api/session", { method: "POST", json: { userId } }));
  }

  const signOut = () =>
    run(async () => {
      await api("/api/session", { method: "DELETE" });
      router.replace("/login");
    });

  return (
    <div className="account">
      {error && <span className="error" role="alert">{error}</span>}
      <span className="account-label">Switch desk</span>
      <div className="switcher" role="group" aria-label="Demo accounts">
        <div className="desks">
          {DEMO_USERS.map((person) => {
            const current = person.id === user.id;
            return (
              <button
                key={person.id}
                data-open={person.id === shownId}
                style={{ "--person": personColor(person.name) } as CSSProperties}
                aria-current={current || undefined}
                aria-label={current ? `Signed in as ${person.name}` : `Switch to ${person.name}`}
                title={person.name}
                disabled={busy}
                onClick={() => current || switchTo(person.id)}
              >
                <Avatar name={person.name} />
                <span className="switcher-name">{firstName(person.name)}</span>
              </button>
            );
          })}
        </div>
        <button className="sign-out" aria-label="Sign out" title="Sign out" disabled={busy} onClick={signOut}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10" />
          </svg>
        </button>
      </div>
    </div>
  );
}
