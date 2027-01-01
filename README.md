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
- Exact five-word overlap and lexical word-frequency similarity against user-provided or saved texts. Passage evidence is bounded; no AI-authorship inference or plagiarism verdict is produced.
- Optional keyword lookup of up to five Crossref abstracts, DOI metadata lookup, heuristic author-year and numeric bibliography checks, draft citations, duplicates and text integrity checks. Remote failures remain unverified.
- Rule-based writing improvement, extractive study summaries and retrieval, flashcards and source-based quizzes (multiple choice, true/false, cloze and short answers), task tracking and text utilities.
- Text extraction in the browser for TXT, ordinary DOCX, and basic text PDFs. Complex font encodings, scans and OCR are not supported. Verify extracted text. Original binary documents are not persisted.
- Authentication via Sites, persistent D1 records, private owner filtering, data export/deletion, report bookmarks and text/print reports.

## Scope and limitations
This is a functional initial release rather than the requested entire production ML platform. Sites hosts JS Workers/D1, not a Python FastAPI server or PostgreSQL, Redis/Celery, FAISS, or GPU model runtime. A separate backend integration is required for embeddings, web source discovery, full-text citation-claim alignment, generative editing, OCR, model-driven explanations, and institutional/billing workflows. No fictional AI credits, source matches or payment claims.

## Source structure
- `worker/page.html` — theme tokens and layout
- `worker/design.css`, `worker/visuals.js`, `worker/dashboard.js` — themes, illustrations and dashboard
- `worker/review.js`, `worker/academic.js` — reviewer decisions, study exercises and reference checks
- `worker/client.js` — UI, navigation, extraction, previews and client interactions
- `worker/backend.js` — protected API, analysis and storage
- `drizzle/0000_workspace.sql` — schema
- `scripts/generate.mjs` — compose portable worker
- `scripts/test.mjs` — backend integration tests
