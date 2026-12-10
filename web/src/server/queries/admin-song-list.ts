import { desc } from "drizzle-orm";
import type { Db } from "@/db";
import { songs } from "@/db/schema";

const LIST_LIMIT = 100;

export type AdminSongListItem = {
  id: string;
  title: string;
  artistDisplayName: string | null;
  status: string;
  updatedAt: Date;
};

export async function listSongsForAdmin(db: Db): Promise<AdminSongListItem[]> {
  return db
    .select({
      id: songs.id,
      title: songs.title,
      artistDisplayName: songs.artistDisplayName,
      status: songs.status,
      updatedAt: songs.updatedAt,
    })
    .from(songs)
    .orderBy(desc(songs.updatedAt))
    .limit(LIST_LIMIT);
}