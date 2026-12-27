import { createHmac, timingSafeEqual } from "node:crypto";

const sign = (payload: string, secret: string) =>
  createHmac("sha256", secret).update(payload).digest("base64url");

export function createToken(userId: string, expiresAt: number, secret: string): string {
  const payload = `${userId}.${expiresAt}`;
  return `${payload}.${sign(payload, secret)}`;
}

/** Returns the user id, or null if the token is malformed, altered or expired. */
export function readToken(token: string | undefined, secret: string, now = Date.now()): string | null {
  const [userId, expiresAt, signature, ...rest] = token?.split(".") ?? [];
  if (!userId || !expiresAt || !signature || rest.length > 0) return null;

  const expected = Buffer.from(sign(`${userId}.${expiresAt}`, secret));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

  return Number(expiresAt) > now ? userId : null;
}
