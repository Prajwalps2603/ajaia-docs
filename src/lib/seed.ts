import type { InStatement } from "@libsql/client";
import type { User } from "./types";

/** Demo accounts. Sign-in is one click, so reviewers can switch between them. */
export const DEMO_USERS: User[] = [
  { id: "u_maya", name: "Maya Chen", email: "maya@example.com" },
  { id: "u_leo", name: "Leo Martins", email: "leo@example.com" },
  { id: "u_priya", name: "Priya Shah", email: "priya@example.com" },
];

const LAUNCH_PLAN = `<h1>Spring launch plan</h1>
<p>Maya owns this document. <strong>Leo can edit it</strong> and <strong>Priya can only view it</strong>, so you can sign in as each of them to compare.</p>
<h2>Goals</h2>
<ul><li><p>Ship the onboarding checklist to every new workspace</p></li><li><p>Cut time to first shared document to <em>under five minutes</em></p></li></ul>
<h2>Next steps</h2>
<ol><li><p>Agree the rollout order</p></li><li><p>Draft the announcement</p></li><li><p>Book the <u>go / no-go</u> review</p></li></ol>`;

const NOTES = `<h1>Interview notes</h1><p>Leo's own document. He hasn't shared it, so nobody else can open it.</p>`;

export function seedStatements(now = new Date().toISOString()): InStatement[] {
  const addDocument = (id: string, title: string, content: string, owner: string): InStatement => ({
    sql: `INSERT OR IGNORE INTO documents
            (id, title, content, owner_id, version, created_at, updated_at, updated_by)
          VALUES (?, ?, ?, ?, 1, ?, ?, ?)`,
    args: [id, title, content, owner, now, now, owner],
  });
  const addShare = (documentId: string, userId: string, role: string): InStatement => ({
    sql: "INSERT OR IGNORE INTO shares (document_id, user_id, role, created_at) VALUES (?, ?, ?, ?)",
    args: [documentId, userId, role, now],
  });

  return [
    ...DEMO_USERS.map((user) => ({
      sql: "INSERT OR IGNORE INTO users (id, name, email) VALUES (?, ?, ?)",
      args: [user.id, user.name, user.email],
    })),
    addDocument("demo-launch-plan", "Spring launch plan", LAUNCH_PLAN, "u_maya"),
    addDocument("demo-interview-notes", "Interview notes", NOTES, "u_leo"),
    addShare("demo-launch-plan", "u_leo", "editor"),
    addShare("demo-launch-plan", "u_priya", "viewer"),
  ];
}
