CREATE TABLE IF NOT EXISTS documents (id TEXT PRIMARY KEY, owner TEXT NOT NULL, name TEXT NOT NULL, category TEXT NOT NULL DEFAULT 'Other', format TEXT NOT NULL, content TEXT NOT NULL, created TEXT NOT NULL, updated TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS documents_owner ON documents(owner,updated);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, owner TEXT NOT NULL, name TEXT NOT NULL, kind TEXT NOT NULL, document_id TEXT, payload TEXT NOT NULL, created TEXT NOT NULL, bookmarked INTEGER NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS reports_owner ON reports(owner,created);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS preferences (owner TEXT PRIMARY KEY, payload TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, owner TEXT NOT NULL, title TEXT NOT NULL, subject TEXT NOT NULL, due TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS sessions_owner ON sessions(owner,created);
