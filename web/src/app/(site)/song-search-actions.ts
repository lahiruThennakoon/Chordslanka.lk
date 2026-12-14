"use server";

import { getDb } from "@/db";
import { searchSongTitles, type SongCard } from "@/server/queries/catalog";
import { searchAllowed } from "@/server/search-limit";

const LIMIT = 40;

/** Songs matching what is typed in the song index's search box, and whether there are more. */
export async function searchSongsAction(query: string): Promise<{ songs: SongCard[]; more: boolean }> {
  if (typeof query !== "string") return { songs: [], more: false };
  // The count and the search go out together; past the limit the answer is simply empty.
  const [allowed, rows] = await Promise.all([
    searchAllowed(),
    searchSongTitles(getDb(), query.slice(0, 120), LIMIT + 1),
  ]);
  if (!allowed) return { songs: [], more: false };
  return { songs: rows.slice(0, LIMIT), more: rows.length > LIMIT };
}
