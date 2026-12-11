import { desc, eq } from "drizzle-orm";
import type { Db } from "@/db";
import { songs } from "@/db/schema";

export type RecentPublishedSong = {
  id: string;
  title: string;
  artistDisplayName: string | null;
  keySignature: string | null;
};

export async function listRecentPublishedSongs(
  db: Db,
  limit = 8,
): Promise<RecentPublishedSong[]> {
  return db
    .select({
      id: songs.id,
      title: songs.title,
      artistDisplayName: songs.artistDisplayName,
      keySignature: songs.keySignature,
    })
    .from(songs)
    .where(eq(songs.status, "published"))
    .orderBy(desc(songs.updatedAt))
    .limit(limit);
}
