import { z } from "zod";
import { getDb } from "@/lib/db";
import { deleteDocument, getDocument, renameDocument, saveContent } from "@/lib/documents";
import { readJson, route } from "@/lib/route";
import { requireUser } from "@/lib/session";

type Context = { params: Promise<{ id: string }> };

/** With `?since=<version>`, skips the content if nothing has changed. */
export const GET = (request: Request, { params }: Context) =>
  route(async () => {
    const user = await requireUser();
    const document = await getDocument(await getDb(), user.id, (await params).id);
    const since = new URL(request.url).searchParams.get("since");
    if (since !== null && Number(since) === document.version) {
      const { content: _unchanged, ...rest } = document;
      return rest;
    }
    return document;
  });

const Patch = z.union(
  [
    z.strictObject({ title: z.string() }),
    z.strictObject({ content: z.string(), baseVersion: z.number().int().positive() }),
  ],
  "Send either a title, or content with a baseVersion.",
);

export const PATCH = (request: Request, { params }: Context) =>
  route(async () => {
    const user = await requireUser();
    const { id } = await params;
    const patch = await readJson(request, Patch);
    const db = await getDb();
    return "title" in patch
      ? renameDocument(db, user.id, id, patch.title)
      : saveContent(db, user.id, id, patch.content, patch.baseVersion);
  });

export const DELETE = (_request: Request, { params }: Context) =>
  route(async () => {
    const user = await requireUser();
    await deleteDocument(await getDb(), user.id, (await params).id);
  });
