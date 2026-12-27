# Ajaia Docs

A small shared document editor: write formatted documents in the browser, import files, and share with teammates as editors or viewers.

**Live app:** https://ajaia-docs-tau-one.vercel.app

## Try it in two minutes

There are no passwords. Pick an account on the sign-in page.

| Account | Email | What they start with |
| --- | --- | --- |
| Maya Chen | maya@example.com | Owns "Spring launch plan" |
| Leo Martins | leo@example.com | Can **edit** Maya's plan, and owns a private document |
| Priya Shah | priya@example.com | Can only **view** Maya's plan |

1. Sign in as **Maya**, create a document, format some text and rename it. It saves as you type.
2. Click **Share** and add `leo@example.com` with "Can edit".
3. Open a private window, sign in as **Leo**, and open the document under "Shared with you".
4. Type as Leo. Maya's open page updates within about four seconds.
5. Go back to the document list, click **Import a file**, and choose something from [`samples/`](samples).

Everyone testing the live app shares these accounts, so you may see other people's documents.

## Run it locally

You need Node.js 20.9 or later. There is nothing else to install or configure.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Data is kept in a SQLite file at `data/app.db`. Delete the `data` folder to start again with the demo content.

## Tests

```bash
npm test            # access rules, saving, file import, autosave, sessions
npm run test:e2e    # full flows in a real browser (needs Google Chrome installed)
npm run typecheck
```

To run the browser tests against a deployment, set `BASE_URL` to its address first.

## Supported files

Import accepts `.txt`, `.md` and `.docx` up to 2 MB, and always creates a new document. Headings, bold, italic, underline, strikethrough, lists, quotes, code and links are kept. Images are left out, and tables become plain lines of text. Any document can be exported as Markdown. Markdown has no fonts, text sizes, colours or alignment, so those stay in the app and are left out of exported files; use Print to keep them.

## Deploy your own copy

The app runs on Vercel with a [Turso](https://turso.tech) database. Both have free plans.

1. Import the repository into Vercel and add the Turso integration. It sets `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.
2. Set `SESSION_SECRET` to a long random string.
3. Deploy. Tables and demo data are created on the first request.

## More

- [ARCHITECTURE.md](ARCHITECTURE.md): how it works, and what was left out and why
- [AI_WORKFLOW.md](AI_WORKFLOW.md): how AI tools were used
- [SUBMISSION.md](SUBMISSION.md): what is in this submission
