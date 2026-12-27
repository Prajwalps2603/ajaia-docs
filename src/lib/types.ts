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
  /** Names of the people other than the owner who can open it. */
  sharedWith: string[];
}

export interface PreviewLine {
  kind: "heading" | "text" | "item";
  text: string;
}

export interface ListedDocument extends DocumentSummary {
  preview: PreviewLine[];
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
