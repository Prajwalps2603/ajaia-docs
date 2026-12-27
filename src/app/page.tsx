import { redirect } from "next/navigation";
import { AccountMenu } from "@/components/AccountMenu";
import { DocumentList } from "@/components/DocumentList";
import { NewDocument } from "@/components/NewDocument";
import { getDb } from "@/lib/db";
import { listDocuments } from "@/lib/documents";
import { getUser } from "@/lib/session";

export default async function HomePage() {
  const user = await getUser();
  if (!user) redirect("/login");

  const documents = await listDocuments(await getDb(), user.id);
  const owned = documents.filter((document) => document.role === "owner");
  const shared = documents.filter((document) => document.role !== "owner");

  return (
    <>
      <header className="topbar">
        <span className="brand">Ajaia Docs</span>
        <AccountMenu user={user} />
      </header>
      <main className="home">
        <NewDocument />
        <DocumentList
          title="Owned by you"
          documents={owned}
          empty="You haven't created any documents yet. Start a new one, or import a file."
        />
        <DocumentList
          title="Shared with you"
          documents={shared}
          empty="Nothing has been shared with you yet."
        />
      </main>
    </>
  );
}
