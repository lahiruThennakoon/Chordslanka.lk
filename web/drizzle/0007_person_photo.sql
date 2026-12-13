ALTER TABLE "persons" ADD COLUMN IF NOT EXISTS "photo_url" text;--> statement-breakpoint
ALTER TABLE "persons" ADD COLUMN IF NOT EXISTS "photo_credit" text;--> statement-breakpoint
ALTER TABLE "persons" ADD COLUMN IF NOT EXISTS "photo_source_url" text;
