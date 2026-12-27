import { mkdirSync } from "node:fs";
import { createClient, type Client } from "@libsql/client";
import { seedStatements } from "./seed";

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id    TEXT PRIMARY KEY,
    name  TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE
  )`,
  `CREATE TABLE IF NOT EXISTS documents (
    id         TEXT PRIMARY KEY,
    title      TEXT NOT NULL,
    content    TEXT NOT NULL,
    owner_id   TEXT NOT NULL REFERENCES users(id),
    version    INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    updated_by TEXT NOT NULL REFERENCES users(id)
  )`,
  `CREATE TABLE IF NOT EXISTS shares (
    document_id TEXT NOT NULL REFERENCES documents(id),
    user_id     TEXT NOT NULL REFERENCES users(id),
    role        TEXT NOT NULL CHECK (role IN ('viewer', 'editor')),
    created_at  TEXT NOT NULL,
    PRIMARY KEY (document_id, user_id)
  )`,
  `CREATE INDEX IF NOT EXISTS documents_by_owner ON documents(owner_id)`,
  `CREATE INDEX IF NOT EXISTS shares_by_user ON shares(user_id)`,
];

/** Creates the tables, then adds the demo data if the database is new. */
export async function initialise(db: Client): Promise<Client> {
  await db.batch(SCHEMA, "write");
  // Seed only once. Otherwise demo documents that somebody deleted would come
  // back on the next cold start.
  const { rows } = await db.execute("SELECT 1 FROM users LIMIT 1");
  if (rows.length === 0) await db.batch(seedStatements(), "write");
  return db;
}

function connect(): Client {
  const url = process.env.TURSO_DATABASE_URL;
  if (url) return createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

  if (process.env.VERCEL) {
    // Writing to the local disk would appear to work, then lose everything.
    throw new Error("TURSO_DATABASE_URL must be set on Vercel.");
  }
  mkdirSync("data", { recursive: true });
  return createClient({ url: process.env.LOCAL_DATABASE_URL ?? "file:data/app.db" });
}

// Kept on globalThis so hot reloads in development reuse one connection.
const cache = globalThis as unknown as { __db?: Promise<Client> };

export function getDb(): Promise<Client> {
  cache.__db ??= (async () => initialise(connect()))().catch((error) => {
    cache.__db = undefined; // let the next request try again
    throw error;
  });
  return cache.__db;
}
