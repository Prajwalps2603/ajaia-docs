import { randomUUID } from "node:crypto";
import type { Client, Row } from "@libsql/client";
import { AppError, forbidden, invalid, notFound } from "./errors";
import { previewOf } from "./preview";
import { sanitizeDocument } from "./sanitize";
import {
  canEdit,
  type DocumentDetail,
  type DocumentSummary,
  type ListedDocument,
  type Role,
  type Share,
  type ShareRole,
  type User,
} from "./types";

/**
 * All document reads and writes, and all access rules, live in this file.
 * Every function takes the acting user's id and checks it, so a route cannot
 * forget to.
 */

export const UNTITLED = "Untitled document";
export const MAX_TITLE_LENGTH = 200;
export const MAX_CONTENT_LENGTH = 1_000_000;

const SELECT_VISIBLE = `
  SELECT d.id, d.title, d.content, d.version, d.updated_at,
         owner.name AS owner_name,
         updater.name AS updated_by_name,
         CASE WHEN d.owner_id = :user THEN 'owner' ELSE mine.role END AS role,
         (SELECT json_group_array(u.name) FROM shares s
            JOIN users u ON u.id = s.user_id WHERE s.document_id = d.id) AS shared_with
    FROM documents d
    JOIN users owner ON owner.id = d.owner_id
    JOIN users updater ON updater.id = d.updated_by
    LEFT JOIN shares mine ON mine.document_id = d.id AND mine.user_id = :user
   WHERE (d.owner_id = :user OR mine.user_id IS NOT NULL)`;

function toSummary(row: Row): DocumentSummary {
  return {
    id: String(row.id),
    title: String(row.title),
    role: row.role as Role,
    ownerName: String(row.owner_name),
    updatedAt: String(row.updated_at),
    updatedByName: String(row.updated_by_name),
    sharedWith: JSON.parse(String(row.shared_with)) as string[],
  };
}

export async function listDocuments(db: Client, userId: string): Promise<ListedDocument[]> {
  const { rows } = await db.execute({
    sql: `${SELECT_VISIBLE} ORDER BY d.updated_at DESC`,
    args: { user: userId },
  });
  return rows.map((row) => ({ ...toSummary(row), preview: previewOf(String(row.content)) }));
}

export async function getDocument(db: Client, userId: string, id: string): Promise<DocumentDetail> {
  const { rows } = await db.execute({
    sql: `${SELECT_VISIBLE} AND d.id = :id`,
    args: { user: userId, id },
  });
  const row = rows[0];
  if (!row) throw notFound();
  return { ...toSummary(row), content: String(row.content), version: Number(row.version) };
}

async function requireEditor(db: Client, userId: string, id: string) {
  const document = await getDocument(db, userId, id);
  if (!canEdit(document.role)) throw forbidden("You have view-only access to this document.");
  return document;
}

async function requireOwner(db: Client, userId: string, id: string, action: string) {
  const document = await getDocument(db, userId, id);
  if (document.role !== "owner") throw forbidden(`Only the owner can ${action}.`);
  return document;
}

function cleanTitle(title: string): string {
  const cleaned = title.replace(/\s+/g, " ").trim();
  if (cleaned.length > MAX_TITLE_LENGTH) {
    throw invalid(`Titles can be up to ${MAX_TITLE_LENGTH} characters long.`);
  }
  return cleaned || UNTITLED;
}

function cleanContent(content: string): string {
  if (content.length > MAX_CONTENT_LENGTH) {
    throw new AppError(413, "too_large", "This document is too large to save.");
  }
  return sanitizeDocument(content);
}

export async function createDocument(
  db: Client,
  userId: string,
  input: { title?: string; content?: string } = {},
): Promise<{ id: string }> {
  const id = randomUUID();
  const now = new Date().toISOString();
  await db.execute({
    sql: `INSERT INTO documents
            (id, title, content, owner_id, version, created_at, updated_at, updated_by)
          VALUES (?, ?, ?, ?, 1, ?, ?, ?)`,
    args: [id, cleanTitle(input.title ?? ""), cleanContent(input.content ?? ""), userId, now, now, userId],
  });
  return { id };
}

/** Doesn't change the version, so a rename never conflicts with typing. */
export async function renameDocument(db: Client, userId: string, id: string, title: string) {
  await requireEditor(db, userId, id);
  const cleaned = cleanTitle(title);
  await db.execute({
    sql: "UPDATE documents SET title = ?, updated_at = ?, updated_by = ? WHERE id = ?",
    args: [cleaned, new Date().toISOString(), userId, id],
  });
  return { title: cleaned };
}

/**
 * Saves only if nobody else has saved since `baseVersion`. The check is part
 * of the UPDATE, so two simultaneous saves cannot both succeed.
 */
export async function saveContent(
  db: Client,
  userId: string,
  id: string,
  content: string,
  baseVersion: number,
): Promise<{ version: number }> {
  await requireEditor(db, userId, id);
  const result = await db.execute({
    sql: `UPDATE documents
             SET content = ?, version = version + 1, updated_at = ?, updated_by = ?
           WHERE id = ? AND version = ?`,
    args: [cleanContent(content), new Date().toISOString(), userId, id, baseVersion],
  });
  if (result.rowsAffected === 0) {
    const latest = await getDocument(db, userId, id);
    throw new AppError(409, "conflict", `${latest.updatedByName} saved a newer version.`, {
      updatedByName: latest.updatedByName,
    });
  }
  return { version: baseVersion + 1 };
}

export async function deleteDocument(db: Client, userId: string, id: string) {
  await requireOwner(db, userId, id, "delete this document");
  await db.batch(
    [
      { sql: "DELETE FROM shares WHERE document_id = ?", args: [id] },
      { sql: "DELETE FROM documents WHERE id = ?", args: [id] },
    ],
    "write",
  );
}

/** Anyone who can open a document can see who else is on it. */
export async function listShares(db: Client, userId: string, id: string) {
  await getDocument(db, userId, id);
  const [owner, shares] = await db.batch(
    [
      {
        sql: `SELECT u.id, u.name, u.email FROM documents d
                JOIN users u ON u.id = d.owner_id WHERE d.id = ?`,
        args: [id],
      },
      {
        sql: `SELECT u.id, u.name, u.email, s.role FROM shares s
                JOIN users u ON u.id = s.user_id
               WHERE s.document_id = ? ORDER BY s.created_at, u.name`,
        args: [id],
      },
    ],
    "read",
  );
  const toUser = (row: Row): User => ({
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
  });
  return {
    owner: toUser(owner!.rows[0]!),
    shares: shares!.rows.map((row): Share => ({ user: toUser(row), role: row.role as ShareRole })),
  };
}

/** Grants access, or changes the role of someone who already has it. */
export async function shareDocument(
  db: Client,
  userId: string,
  id: string,
  email: string,
  role: ShareRole,
) {
  await requireOwner(db, userId, id, "share this document");
  const { rows } = await db.execute({
    sql: "SELECT id FROM users WHERE email = ?",
    args: [email.trim().toLowerCase()],
  });
  const target = rows[0];
  if (!target) throw new AppError(404, "no_such_user", `Nobody here uses the email ${email.trim()}.`);
  if (target.id === userId) throw invalid("You already own this document.");

  await db.execute({
    sql: `INSERT INTO shares (document_id, user_id, role, created_at) VALUES (?, ?, ?, ?)
          ON CONFLICT (document_id, user_id) DO UPDATE SET role = excluded.role`,
    args: [id, String(target.id), role, new Date().toISOString()],
  });
}

/** The owner can remove anyone. Everyone else can only remove themselves. */
export async function removeShare(db: Client, userId: string, id: string, targetUserId: string) {
  if (targetUserId === userId) await getDocument(db, userId, id);
  else await requireOwner(db, userId, id, "remove people");
  await db.execute({
    sql: "DELETE FROM shares WHERE document_id = ? AND user_id = ?",
    args: [id, targetUserId],
  });
}
