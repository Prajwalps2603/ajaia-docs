import { getDb } from "@/lib/db";
import { createDocument } from "@/lib/documents";
import { invalid } from "@/lib/errors";
import { importFile } from "@/lib/import-file";
import { route } from "@/lib/route";
import { requireUser } from "@/lib/session";

export const POST = (request: Request) =>
  route(async () => {
    const user = await requireUser();
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) throw invalid("Choose a file to import.");

    const imported = await importFile(file.name, new Uint8Array(await file.arrayBuffer()));
    return createDocument(await getDb(), user.id, imported);
  });
