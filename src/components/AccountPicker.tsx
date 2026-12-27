"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api-client";
import type { User } from "@/lib/types";
import { Avatar } from "./Avatar";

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
        {users.map((user) => (
          <li key={user.id}>
            <button disabled={busy} onClick={() => signIn(user.id)}>
              <Avatar name={user.name} />
              <span>
                <strong>{user.name}</strong>
                <small>{user.email}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {error && <p className="error" role="alert">{error}</p>}
    </>
  );
}
