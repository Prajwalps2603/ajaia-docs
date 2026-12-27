# AI workflow note

## Tools used

**Claude Code** (Claude Opus 5.6, then Claude Sonnet 5.6 for the later interface changes), working in my editor. It wrote the application code, the tests and the first draft of these notes, and ran the builds, tests and deployment commands. No AI is used inside the product itself.

## Where it sped things up

- **First working version.** The database, access rules, API, editor and tests were drafted together, which left more of the time for reviewing and fixing.
- **Edge cases in file import.** Word underlines are dropped by the conversion library unless you ask for them, Notepad can save text in an unusual encoding, and Markdown checkboxes have no equivalent in the editor. All three are handled.
- **Two-person tests.** The browser tests sign in as two people at once and force both to save at the same moment, which is slow to check by hand.

## What was changed or rejected

| First version | Problem | Now |
| --- | --- | --- |
| "Switch account" button inside the editor | It signed you out before your last edits were saved | Switching accounts is only on the document list |
| Export link went straight to the download | It could export text from before your latest edits | Saves first, then downloads |
| Failed saves kept retrying after you left the page | Requests with nobody there to see the result | Stops when the page closes |
| Tests used temporary database files | Clean-up failed on Windows, so passing tests were reported as failures | In-memory database |
| Real-time merging of edits | Needs a connection server, and too risky for the time available | Version check with a clear choice (see [ARCHITECTURE.md](ARCHITECTURE.md)) |

The first three came from reading the code again next to screenshots of the running app. The tests were all passing at that point, which is a good reminder that passing tests are not proof. The export and retry fixes now have tests of their own.

**Design.** The first version looked plain and I asked for more character. I then turned down several suggestions, including a patterned background, most of the logo drafts, folder tabs and a decorative typing cursor. I also asked for the app's own popups in place of the browser's boxes, and for a fuller word-processor toolbar with menus.

## How it was checked

- **Correctness:** 41 unit tests. The access rules run real queries against a real database, including every role trying things it isn't allowed to do.
- **Reliability:** 7 browser tests cover the full flows in Chrome: writing and reloading, text styles, sharing, view-only access, removing access, conflicting edits, deleting, import and export. They pass both locally and against the live app.
- **Look and feel:** screenshots of each screen, on desktop and phone sizes.

## My own review

<!-- TODO (Prajwal): replace this section before submitting. Say in your own words what you tested by hand, what you changed or disagreed with, and which decisions were yours. -->
_To be completed._
