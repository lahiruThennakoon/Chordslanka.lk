CREATE TABLE IF NOT EXISTS "member_categories" (
  "id" uuid PRIMARY KEY NOT NULL,
  "member_id" uuid NOT NULL REFERENCES "members"("id") ON DELETE cascade,
  "name" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "member_categories_member_idx" ON "member_categories" USING btree ("member_id");--> statement-breakpoint
ALTER TABLE "member_favorites" ADD COLUMN IF NOT EXISTS "category_id" uuid REFERENCES "member_categories"("id") ON DELETE set null;
