import { and, eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { songs } from "@/db/schema";

export async function findPublishedDuplicate(
  db: Db,
  title: string,
  artistName: string,
) {
  const rows = await db
    .select({ id: songs.id, title: songs.title })
    .from(songs)
    .where(
      and(
        eq(songs.status, "published"),
        sql`lower(${songs.title}) = lower(${title})`,
        sql`lower(${songs.artistDisplayName}) = lower(${artistName})`,
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}