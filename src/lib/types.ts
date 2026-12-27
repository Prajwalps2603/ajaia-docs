export type ShareRole = "viewer" | "editor";
export type Role = "owner" | ShareRole;

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface DocumentSummary {
  id: string;
  title: string;
  role: Role;
  ownerName: string;
  updatedAt: string;
  updatedByName: string;
  /** How many people other than the owner can open it. */
  sharedWith: number;
}

export interface DocumentDetail extends DocumentSummary {
  content: string;
  /** Goes up by one on every content save. Used to detect conflicting edits. */
  version: number;
}

export interface Share {
  user: User;
  role: ShareRole;
}

export const canEdit = (role: Role) => role !== "viewer";
