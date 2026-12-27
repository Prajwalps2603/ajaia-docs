# Submission: Ajaia Docs

**Candidate:** Prajwal M P

| | |
| --- | --- |
| Live app | https://ajaia-docs-tau-one.vercel.app |
| Source code | https://github.com/Prajwalps2603/ajaia-docs |
| Walkthrough video | https://drive.google.com/file/d/1hYOHX7YJh5trMT_75_3K-dFwp3_QC2_U/view?usp=sharing |

## Test accounts

No passwords. Choose one on the sign-in page.

| Account | Email | Access to "Spring launch plan" |
| --- | --- | --- |
| Maya Chen | maya@example.com | Owner |
| Leo Martins | leo@example.com | Can edit |
| Priya Shah | priya@example.com | View only |

To see sharing from both sides, sign in as a second person in a private window.

## What is included

| Item | What it is |
| --- | --- |
| `src/` | Application source code |
| `tests/` | Automated tests: `unit/` and `e2e/` (browser) |
| `samples/` | Files to try importing: `.txt`, `.md` and `.docx` |
| `screenshots/` | The main screens |
| `README.md` | Setup, tests and deployment |
| `ARCHITECTURE.md` | Priorities, decisions and what was left out |
| `AI_WORKFLOW.md` | How AI tools were used and checked |
| `VIDEO_URL.txt` | Link to the walkthrough video |

## Run it locally

With Node.js 20.9 or later:

```bash
npm install
npm run dev
```

Then open http://localhost:3000. No database or configuration is needed.

## What works

- Create, rename, edit, reopen and delete documents, with autosave
- Headings, bold, italic, underline, strikethrough, links, bulleted and numbered lists, quotes, undo and redo
- Fonts, text size, text colour, highlight, alignment, list indent, divider lines and code blocks
- File, Edit, Insert and View menus, print, zoom and a word count
- Import `.txt`, `.md` and `.docx` files up to 2 MB as new documents
- Share by email as "Can edit" or "View only", change or remove access, or leave a document
- Separate lists for documents you own and documents shared with you
- Other people's changes appear in an open document within about four seconds
- A clear choice when two people edit at once, so nobody's text is silently lost
- Export to Markdown

## What is partial or left out

- **Sign-in is simulated** with three demo accounts. There is no registration.
- **No live cursors or automatic merging.** If two people save at the same moment, one of them chooses which version to keep.
- **Import leaves out images**, and turns tables into plain lines of text. Fonts and colours from Word files aren't kept.
- **Markdown export leaves out fonts, sizes, colours and alignment**, which Markdown can't hold.
- **No comments or version history.**

## Next, with another 2 to 4 hours

1. Version history, so any change can be undone, including a conflict choice
2. A side-by-side view for conflicts
3. Real sign-in, with invitations for new people
