import { and, eq } from "drizzle-orm";
import type { Db } from "@/db";
import { songs } from "@/db/schema";

export async function getPublishedSong(db: Db, songId: string) {
  // Anything that is not an id cannot be a song; asking the database would throw.
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(songId)) return null;
  const rows = await db
    .select({
      id: songs.id,
      title: songs.title,
      artistDisplayName: songs.artistDisplayName,
      contributorName: songs.contributorName,
      contentJson: songs.contentJson,
      keySignature: songs.keySignature,
      beat: songs.beat,
      capo: songs.capo,
      chords: songs.chords,
      updatedAt: songs.updatedAt,
    })
    .from(songs)
    .where(and(eq(songs.id, songId), eq(songs.status, "published")))
    .limit(1);

  return rows[0] ?? null;
}
