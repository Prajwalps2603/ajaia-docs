"use client";

import { useRouter } from "next/navigation";
import { api } from "@/lib/api-client";
import type { User } from "@/lib/types";
import { Avatar } from "./Avatar";

export function AccountMenu({ user }: { user: User }) {
  const router = useRouter();

  async function signOut() {
    await api("/api/session", { method: "DELETE" }).catch(() => {});
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="account">
      <Avatar name={user.name} />
      <span className="account-name">{user.name}</span>
      <button className="button quiet" onClick={signOut}>Switch account</button>
    </div>
  );
}
