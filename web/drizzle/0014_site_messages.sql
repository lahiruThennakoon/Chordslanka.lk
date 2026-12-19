CREATE TABLE IF NOT EXISTS "site_messages" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "topic" text DEFAULT 'general' NOT NULL,
  "message" text NOT NULL,
  "sender_name" text,
  "sender_email" text,
  "status" text DEFAULT 'open' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "site_messages_status_idx" ON "site_messages" USING btree ("status", "created_at");
