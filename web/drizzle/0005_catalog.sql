ALTER TABLE "songs" ADD COLUMN IF NOT EXISTS "chords" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "songs" ADD COLUMN IF NOT EXISTS "search_text" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "songs" ADD COLUMN IF NOT EXISTS "view_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "song_daily_views" (
	"song_id" uuid NOT NULL REFERENCES "songs"("id") ON DELETE cascade,
	"day" date NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "song_daily_views_pk" PRIMARY KEY("song_id","day")
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "song_daily_views_day_idx" ON "song_daily_views" ("day");--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "song_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"artist_name" text,
	"note" text,
	"requester_name" text,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "song_feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"song_id" uuid NOT NULL REFERENCES "songs"("id") ON DELETE cascade,
	"message" text NOT NULL,
	"reporter_name" text,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "songs_status_updated_idx" ON "songs" ("status","updated_at");
