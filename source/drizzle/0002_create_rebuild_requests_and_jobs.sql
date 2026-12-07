DROP TABLE IF EXISTS entries;
--> statement-breakpoint
CREATE TABLE rebuild_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  site_url TEXT NOT NULL,
  niche TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'brief-pending',
  capture_json TEXT,
  references_json TEXT,
  brief_text TEXT,
  approved_at INTEGER,
  approval_note TEXT,
  rejected_at INTEGER,
  rejection_reason TEXT,
  delivery_url TEXT,
  verify_score INTEGER,
  verify_notes TEXT,
  failure_reason TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rebuild_id INTEGER NOT NULL,
  type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  created_at INTEGER NOT NULL,
  claimed_at INTEGER,
  completed_at INTEGER,
  failure_reason TEXT
);
