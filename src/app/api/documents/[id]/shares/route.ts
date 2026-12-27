import { z } from "zod";
import { getDb } from "@/lib/db";
import { listShares, removeShare, shareDocument } from "@/lib/documents";
import { readJson, route } from "@/lib/route";
import { requireUser } from "@/lib/session";

type Context = { params: Promise<{ id: string }> };

const Grant = z.object({
  email: z.string().trim().pipe(z.email("Enter a valid email address.")),
  role: z.enum(["viewer", "editor"], "Choose either viewer or editor."),
});

export const GET = (_request: Request, { params }: Context) =>
  route(async () => {
    const user = await requireUser();
    return listShares(await getDb(), user.id, (await params).id);
  });

export const PUT = (request: Request, { params }: Context) =>
  route(async () => {
    const user = await requireUser();
    const { id } = await params;
    const { email, role } = await readJson(request, Grant);
    const db = await getDb();
    await shareDocument(db, user.id, id, email, role);
    return listShares(db, user.id, id);
  });

export const DELETE = (request: Request, { params }: Context) =>
  route(async () => {
    const user = await requireUser();
    const { userId } = await readJson(request, z.object({ userId: z.string() }));
    await removeShare(await getDb(), user.id, (await params).id, userId);
  });
