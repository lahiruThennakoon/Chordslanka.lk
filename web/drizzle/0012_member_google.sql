-- Members who sign in with Google are matched by Google's own id for them.
ALTER TABLE members ADD COLUMN IF NOT EXISTS google_sub text;
CREATE UNIQUE INDEX IF NOT EXISTS members_google_sub_uidx ON members (google_sub);
