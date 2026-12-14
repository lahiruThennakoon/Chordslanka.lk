-- Looking up an artist's songs: the primary key leads with the song, so this side had no index.
CREATE INDEX IF NOT EXISTS "song_persons_person_idx" ON "song_persons" USING btree ("person_id","song_id");--> statement-breakpoint
-- The newest songs.
CREATE INDEX IF NOT EXISTS "songs_published_created_idx" ON "songs" USING btree ("created_at" DESC) WHERE status = 'published';--> statement-breakpoint
-- Removing a song or a category has to find the favourites that point at it.
CREATE INDEX IF NOT EXISTS "member_favorites_song_idx" ON "member_favorites" USING btree ("song_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "member_favorites_category_idx" ON "member_favorites" USING btree ("category_id") WHERE category_id IS NOT NULL;
