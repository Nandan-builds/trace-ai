# TRACE AI — Academic intelligence workspace

A private, server-backed ChatGPT Site. The Cloudflare Worker serves a responsive JavaScript UI and authenticated API, with a D1 database for user-owned documents, reports, settings and study plans. The Site dispatch supplies the authenticated user ID; all persistent operations scope their queries to that ID.

## Run and test
```sh
npm run build
npm test
npm run validate
npm run dev
```
The development server uses an in-memory SQLite database and an explicitly marked preview-only identity. It is not part of the production artifact.

## Connected functionality
- Light, dark, sage themes, responsive dashboard, sidebar and feature animations.
- Trace Detector measures the percentage of words in sentences with one or more writing signals. Underlines indicate two or more signals (red), one (orange), or zero (yellow). These English-oriented rules do not establish AI authorship.
- Trace Checker reports the union of matching word sequences of length five or longer. Sources include pasted material, up to eight recent saved documents, and up to five Crossref abstracts retrieved using optional search keywords. This measures text overlap within those sources only. Older reports can still be opened.
- Rule-based writing improvement, extractive study summaries and retrieval, flashcards and source-based quizzes (multiple choice, true/false, cloze and short answers), task tracking and text utilities.
- Browser extraction from TXT, Word 97–2003 DOC, DOCX and selectable PDF text. PDF.js 5.6.205 is bundled under the Apache 2.0 license in worker/vendor. Scans require OCR before upload. Original binary documents stay in the browser.
- Authentication via Sites, persistent D1 records, private owner filtering, data export/deletion, report bookmarks and text/print reports.

## Scope and limitations
The site uses JavaScript Workers and D1. It has no external AI model, OCR service or web-wide similarity index. Check extracted text before running a review.

## Source structure
- `worker/page.html` — theme tokens and layout
- `worker/design.css`, `worker/visuals.js`, `worker/dashboard.js` — themes, illustrations and dashboard
- `worker/review.js`, `worker/academic.js` — reviewer decisions, study exercises and abstract lookup
- `worker/client.js` — UI, navigation and client interactions
- worker/editors.js and worker/editors.css — text editors and reports
- worker/routes.js and worker/imports.js — asset delivery and document readers
- `worker/backend.js` — protected API, analysis and storage
- `drizzle/0000_workspace.sql` — schema
- `scripts/generate.mjs` — compose portable worker
- `scripts/test.mjs` — backend integration tests
