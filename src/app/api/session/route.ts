import { z } from "zod";
import { readJson, route } from "@/lib/route";
import { signIn, signOut } from "@/lib/session";

export const POST = (request: Request) =>
  route(async () => {
    const { userId } = await readJson(request, z.object({ userId: z.string() }));
    await signIn(userId);
  });

export const DELETE = () => route(signOut);
