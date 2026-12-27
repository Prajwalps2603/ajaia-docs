# Architecture note

## What I prioritised

The brief lists many features, but a shared editor stands or falls on two things: **people must not lose their writing**, and **people must not see or change what they shouldn't**. I put the depth there and kept everything else simple.

## Shape of the app

One Next.js app (TypeScript) serves the pages and the API. The editor is TipTap. Data is in SQLite.

```
src/app/          pages and API routes (thin: check the session, validate, call lib)
src/components/   editor, toolbar, share dialog, document lists
src/lib/
  documents.ts    every document query and every access rule
  autosave.ts     when to save, retry or stop
  import-file.ts  .txt, .md and .docx to document HTML
  sanitize.ts     the only HTML a document may contain
```

There are three tables: `users`, `documents` (with `owner_id` and `version`) and `shares` (document, user, role).

## Key decisions

**Access rules live in one file.** Every function in `documents.ts` takes the acting user and checks their role before doing anything, so a route can't forget to. Owners can do everything. Editors can change the text and title. Viewers can read. Anyone else gets the same "not found" answer as for a document that doesn't exist, so a guessed link reveals nothing.

**Two people editing never silently overwrite each other.** Each save says which version it started from, and the database accepts it only if that is still the latest. If someone else saved first, the app keeps your text on screen and asks which version to use. An open document also checks for changes every four seconds and updates itself if you have nothing unsaved.

I chose this over real-time merging (such as Yjs). Merging needs a long-lived connection server, which doesn't fit serverless hosting, and doing it badly in the time available would risk the one thing that matters most. The cost is that two people typing at the same moment have to choose between versions.

**Autosave tells the truth.** It sends one save at a time, saves again if you typed during the last one, and retries after a network failure. It never shows "Saved" while there are changes the server doesn't have.

**Documents are stored as cleaned HTML.** The editor, the importers and the Markdown export all read it directly. The server strips it to a short list of allowed tags on every write, because the API can be called without the editor.

**The same database engine everywhere.** Local development uses a SQLite file, so reviewers need no setup. The live app uses Turso, which is hosted SQLite, because Vercel's disk is wiped between runs. If the Turso settings are missing on Vercel, the app fails with a clear error instead of appearing to save.

**Sign-in is simulated.** You choose a demo account without a password, which the brief allows. After that it is a real session: a signed, HTTP-only cookie that the server checks on every request.

## What I left out

| Left out | Why |
| --- | --- |
| Live cursors and merging | See above. Version checks cover the data-loss risk at a fraction of the cost. |
| Real accounts and invitations | Doesn't help show the sharing model. |
| Images and tables | Need file storage and much more editor work. |
| Comments and version history | Useful, but the core flows came first. |

From the optional list, I added viewer and editor roles and Markdown export, because both were small once the core was in place.

## Known limits

- When there is a conflict you pick one whole version. There is no side-by-side comparison.
- When someone else's changes arrive, your cursor stays at the same position by count, so it can shift if they added text above it.
- There is no rate limiting, and the demo accounts are open to anyone with the link.

## With another 2 to 4 hours

1. Version history, which would also make resolving a conflict reversible.
2. A comparison view for conflicts.
3. Real sign-in, with invitations for people who don't have an account yet.
