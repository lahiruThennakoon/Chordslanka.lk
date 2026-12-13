import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { songs } from "@/db/schema";

export type AdminSongRow = {
  id: string;
  title: string;
  status: (typeof songs.$inferSelect)["status"];
  source: (typeof songs.$inferSelect)["source"];
  contributorName: string | null;
  artistDisplayName: string | null;
  contentJson: unknown;
  keySignature: string | null;
  beat: string | null;
  tempoBpm: number | null;
  capo: number | null;
  updatedAt: Date;
};

export async function getSongForAdmin(
  db: Db,
  songId: string,
): Promise<AdminSongRow | null> {
  const rows = await db
    .select({
      id: songs.id,
      title: songs.title,
      status: songs.status,
      source: songs.source,
      contributorName: songs.contributorName,
      artistDisplayName: songs.artistDisplayName,
      contentJson: songs.contentJson,
      keySignature: songs.keySignature,
      beat: songs.beat,
      tempoBpm: songs.tempoBpm,
      capo: songs.capo,
      updatedAt: songs.updatedAt,
    })
    .from(songs)
    .where(eq(songs.id, songId))
    .limit(1);

  return rows[0] ?? null;
}