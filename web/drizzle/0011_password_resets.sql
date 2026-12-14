CREATE TABLE IF NOT EXISTS "member_password_resets" (
  "token_hash" text PRIMARY KEY NOT NULL,
  "member_id" uuid NOT NULL REFERENCES "members"("id") ON DELETE cascade,
  "expires_at" timestamp with time zone NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "member_password_resets_member_idx" ON "member_password_resets" USING btree ("member_id");
