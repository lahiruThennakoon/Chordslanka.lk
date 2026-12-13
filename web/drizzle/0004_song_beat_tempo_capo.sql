ALTER TABLE "songs" ADD COLUMN IF NOT EXISTS "beat" text;--> statement-breakpoint
ALTER TABLE "songs" ADD COLUMN IF NOT EXISTS "tempo_bpm" integer;--> statement-breakpoint
ALTER TABLE "songs" ADD COLUMN IF NOT EXISTS "capo" integer;
