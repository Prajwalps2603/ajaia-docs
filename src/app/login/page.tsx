import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountPicker } from "@/components/AccountPicker";
import { Logo } from "@/components/Logo";
import { DEMO_USERS } from "@/lib/seed";
import { getUser } from "@/lib/session";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getUser()) redirect("/");
  return (
    <main className="login sign-in">
      <h1><Logo /></h1>
      <p>Choose a demo account to sign in. No password is needed.</p>
      <AccountPicker users={DEMO_USERS} />
      <p className="hint">
        To try sharing, sign in as a second person in a private window. Everyone using this demo
        shares these accounts, so don&apos;t add anything confidential.
      </p>
    </main>
  );
}
