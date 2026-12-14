-- When a member proved the email address is theirs (a link, a password reset, or Google). Null: not yet.
ALTER TABLE members ADD COLUMN IF NOT EXISTS email_verified_at timestamptz;
CREATE TABLE IF NOT EXISTS member_email_verifications (
  token_hash text PRIMARY KEY,
  member_id uuid NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS member_email_verifications_member_idx ON member_email_verifications (member_id);
