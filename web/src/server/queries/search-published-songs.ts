import { and, eq, ilike, or, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { songs } from "@/db/schema";
import { normalizeSearchQuery, toIlikeContains } from "@/lib/search-query";

const MAX_RESULTS = 50;

export type PublishedSongSearchHit = {
  id: string;
  title: string;
  artistDisplayName: string | null;
};

export async function searchPublishedSongs(
  db: Db,
  rawQuery: string,
): Promise<PublishedSongSearchHit[]> {
  const query = normalizeSearchQuery(rawQuery);
  if (!query) {
    return [];
  }

  const pattern = toIlikeContains(query);

  return db
    .select({
      id: songs.id,
      title: songs.title,
      artistDisplayName: songs.artistDisplayName,
    })
    .from(songs)
    .where(
      and(
        eq(songs.status, "published"),
        or(
          ilike(songs.title, pattern),
          ilike(songs.artistDisplayName, pattern),
        ),
      ),
    )
    .orderBy(sql`lower(${songs.title}) asc`)
    .limit(MAX_RESULTS);
}