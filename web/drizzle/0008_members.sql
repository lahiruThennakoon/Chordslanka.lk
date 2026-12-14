CREATE TABLE IF NOT EXISTS "members" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "email" text NOT NULL,
  "name" text NOT NULL,
  "password_hash" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "members_email_unique" UNIQUE("email")
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "member_sessions" (
  "token_hash" text PRIMARY KEY NOT NULL,
  "member_id" uuid NOT NULL REFERENCES "members"("id") ON DELETE cascade,
  "expires_at" timestamp with time zone NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "member_sessions_member_idx" ON "member_sessions" USING btree ("member_id");--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "member_favorites" (
  "member_id" uuid NOT NULL REFERENCES "members"("id") ON DELETE cascade,
  "song_id" uuid NOT NULL REFERENCES "songs"("id") ON DELETE cascade,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "member_favorites_pk" PRIMARY KEY("member_id","song_id")
);
