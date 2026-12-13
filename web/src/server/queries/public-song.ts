import { and, eq } from "drizzle-orm";
import type { Db } from "@/db";
import { songs } from "@/db/schema";

export async function getPublishedSong(db: Db, songId: string) {
  const rows = await db
    .select({
      id: songs.id,
      title: songs.title,
      artistDisplayName: songs.artistDisplayName,
      contributorName: songs.contributorName,
      contentJson: songs.contentJson,
      keySignature: songs.keySignature,
      beat: songs.beat,
      tempoBpm: songs.tempoBpm,
      capo: songs.capo,
    })
    .from(songs)
    .where(and(eq(songs.id, songId), eq(songs.status, "published")))
    .limit(1);

  return rows[0] ?? null;
}