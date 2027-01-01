# TRACE AI — Academic intelligence workspace

A private, server-backed ChatGPT Site. The Cloudflare Worker serves a responsive JavaScript UI and authenticated API, with a D1 database for user-owned documents, reports, settings and study plans. The Site dispatch supplies the authenticated user ID; all persistent operations scope their queries to that ID.

## Run and test
```sh
npm run build
npm test
node scripts/checker-tests.mjs
npm run validate
npm run dev
```
The development server uses an in-memory SQLite database and an explicitly marked preview-only identity. It is not part of the production artifact.

## Connected functionality
- Light, dark, sage themes, responsive dashboard, sidebar and feature animations.
- Trace Detector measures the percentage of words in sentences with one or more writing signals. Underlines indicate two or more signals (red), one (orange), or zero (yellow). These English-oriented rules do not establish AI authorship.
- Trace Checker retrieves up to 32 candidate excerpts using a five-word TF-IDF index fitted on 1,565 scientific software documentation and public-domain excerpts. The trained index ships with the site. The optional offline fitting script uses scikit-learn, SciPy and NumPy. The bundled licenses are in worker/vendor/SOURCE-LICENSES.
- Each scan checks exact word runs against retrieved sources and up to eight recent user documents. The current document ID is excluded. Optional Wikipedia and Crossref queries use at most two recognized public topic labels. The UI never sends original passages to search providers. Remote failures are reported. A score measures matched word coverage in the checked material only.
- Checker and Humanizer offer English spelling and grammar suggestions. The local spelling vocabulary is derived from SCOWL. See worker/vendor/SCOWL-LICENSE. Citation corrections support APA and MLA. Missing years require a reference match.
- Study Tools builds both flashcards and 5–10 questions from the same material. Short inputs may include questions about structure. Older reports remain accessible.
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
