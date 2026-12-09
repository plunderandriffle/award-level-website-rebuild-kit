ALTER TABLE rebuild_requests ADD COLUMN source_type TEXT DEFAULT 'website' NOT NULL;
--> statement-breakpoint
ALTER TABLE rebuild_requests ADD COLUMN business_name TEXT;
--> statement-breakpoint
ALTER TABLE rebuild_requests ADD COLUMN instagram_url TEXT;
--> statement-breakpoint
ALTER TABLE rebuild_requests ADD COLUMN facebook_url TEXT;
--> statement-breakpoint
ALTER TABLE rebuild_requests ADD COLUMN google_url TEXT;
--> statement-breakpoint
ALTER TABLE rebuild_requests ADD COLUMN location TEXT;
--> statement-breakpoint
ALTER TABLE rebuild_requests ADD COLUMN business_notes TEXT;
