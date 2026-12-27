import { cookies } from "next/headers";
import { getDb } from "./db";
import { AppError, unauthorized } from "./errors";
import { createToken, readToken } from "./session-token";
import type { User } from "./types";

const COOKIE = "session";
const LIFETIME_SECONDS = 60 * 60 * 24 * 7;

function secret(): string {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (process.env.VERCEL) throw new Error("SESSION_SECRET must be set on Vercel.");
  return "local-development-only";
}

async function findUser(id: string): Promise<User | null> {
  const db = await getDb();
  const { rows } = await db.execute({
    sql: "SELECT id, name, email FROM users WHERE id = ?",
    args: [id],
  });
  const row = rows[0];
  return row ? { id: String(row.id), name: String(row.name), email: String(row.email) } : null;
}

export async function getUser(): Promise<User | null> {
  const id = readToken((await cookies()).get(COOKIE)?.value, secret());
  return id ? findUser(id) : null;
}

export async function requireUser(): Promise<User> {
  const user = await getUser();
  if (!user) throw unauthorized();
  return user;
}

export async function signIn(userId: string) {
  if (!(await findUser(userId))) throw new AppError(400, "invalid", "Unknown demo account.");
  const expiresAt = Date.now() + LIFETIME_SECONDS * 1000;
  (await cookies()).set(COOKIE, createToken(userId, expiresAt, secret()), {
    httpOnly: true,
    sameSite: "lax",
    secure: Boolean(process.env.VERCEL),
    path: "/",
    maxAge: LIFETIME_SECONDS,
  });
}

export async function signOut() {
  (await cookies()).delete(COOKIE);
}
