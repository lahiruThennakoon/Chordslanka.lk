import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/db";
import { withDbRetry } from "@/server/db-retry";
import {
  countSongsByLetter,
  getCatalogCounts,
  listContributors,
  listRecentSongs,
  listTopArtists,
  listTopSongs,
} from "./catalog";

/**
 * Catalogue reads that are the same for every visitor, kept ready instead of
 * asked for on each visit. They are refreshed about once an hour, and at once
 * when an admin publishes or edits a song (the "catalog" tag).
 */
export const CATALOG_TAG = "catalog";

export async function getHomeData() {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const db = getDb();
  const [top, recent, artists, letters, counts] = await withDbRetry(() =>
    Promise.all([
      listTopSongs(db, { limit: 8 }),
      listRecentSongs(db, 14),
      listTopArtists(db, { limit: 12 }),
      countSongsByLetter(db),
      getCatalogCounts(db),
    ]),
  );
  return { top, recent, artists, letters, counts };
}

export async function getTopData() {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const db = getDb();
  const [songs, artists] = await withDbRetry(() =>
    Promise.all([listTopSongs(db, { limit: 50 }), listTopArtists(db, { limit: 12 })]),
  );
  return { songs, artists };
}

export async function getRecentSongs() {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  return withDbRetry(() => listRecentSongs(getDb(), 50));
}

export async function getContributors() {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  return withDbRetry(() => listContributors(getDb()));
}
