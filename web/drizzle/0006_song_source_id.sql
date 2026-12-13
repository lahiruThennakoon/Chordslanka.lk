ALTER TABLE "songs" ADD COLUMN IF NOT EXISTS "source_id" text;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "songs_source_id_uidx" ON "songs" USING btree ("source_id");
