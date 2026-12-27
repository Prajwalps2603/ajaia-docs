import { redirect } from "next/navigation";
import type { CSSProperties } from "react";
import { AccountMenu } from "@/components/AccountMenu";
import { DeskArt } from "@/components/DeskArt";
import { DocumentList } from "@/components/DocumentList";
import { Logo } from "@/components/Logo";
import { NewDocument } from "@/components/NewDocument";
import { getDb } from "@/lib/db";
import { listDocuments } from "@/lib/documents";
import { firstName, personColor } from "@/lib/people";
import { getUser } from "@/lib/session";

export default async function HomePage() {
  const user = await getUser();
  if (!user) redirect("/login");

  const documents = await listDocuments(await getDb(), user.id);
  const owned = documents.filter((d) => d.role === "owner");
  const shared = documents.filter((d) => d.role !== "owner");

  return (
    <>
      <header className="topbar home-bar">
        <span className="brand"><Logo /></span>
        <AccountMenu user={user} />
      </header>
      <main className="home">
        <div className="hero" style={{ "--person": personColor(user.name) } as CSSProperties}>
          <div className="hero-title">
            <h1>{firstName(user.name)}&apos;s desk</h1>
            <p className="summary">
              {owned.length} {owned.length === 1 ? "document" : "documents"} of your own, {shared.length} shared with you
            </p>
          </div>
          <NewDocument />
          <DeskArt />
        </div>
        <div className="shelves">
          <DocumentList
            title="Owned by you"
            documents={owned}
            empty="Nothing of your own yet. Start a new document above, or drop a file onto this page."
          />
          <DocumentList
            title="Shared with you"
            documents={shared}
            empty="Nothing has been shared with you yet. When someone shares a document, it lands here."
          />
        </div>
      </main>
    </>
  );
}
