import { getDb } from "@/lib/db";
import { getDocument } from "@/lib/documents";
import { toMarkdown } from "@/lib/markdown";
import { route } from "@/lib/route";
import { requireUser } from "@/lib/session";

export const GET = (_request: Request, { params }: { params: Promise<{ id: string }> }) =>
  route(async () => {
    const user = await requireUser();
    const { title, content } = await getDocument(await getDb(), user.id, (await params).id);
    // Header values must be ASCII, so the real name goes in filename*.
    const name = encodeURIComponent(`${title.replace(/[\\/:*?"<>|]/g, "-")}.md`).replace(/'/g, "%27");
    return new Response(toMarkdown(content), {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="document.md"; filename*=UTF-8''${name}`,
      },
    });
  });
