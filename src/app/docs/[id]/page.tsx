import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DocumentEditor } from "@/components/DocumentEditor";
import { getDb } from "@/lib/db";
import { getDocument } from "@/lib/documents";
import { AppError } from "@/lib/errors";
import { getUser } from "@/lib/session";

export const metadata: Metadata = { title: "Document" };

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const document = await getDocument(await getDb(), user.id, id).catch((error) => {
    if (error instanceof AppError && error.status === 404) return null;
    throw error;
  });

  if (!document) {
    return (
      <main className="login">
        <h1>Document not available</h1>
        <p>It may have been deleted, or it hasn&apos;t been shared with {user.name}.</p>
        <Link className="button primary" href="/">Go to your documents</Link>
      </main>
    );
  }
  return <DocumentEditor key={document.id} initial={document} user={user} />;
}
