import { getDb } from "@/lib/db";
import { createDocument } from "@/lib/documents";
import { route } from "@/lib/route";
import { requireUser } from "@/lib/session";

export const POST = () =>
  route(async () => {
    const user = await requireUser();
    return createDocument(await getDb(), user.id);
  });
