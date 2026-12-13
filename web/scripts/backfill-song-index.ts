import { loadWebEnv } from "../src/lib/load-env";

loadWebEnv();

import { eq } from "drizzle-orm";
import { getDb } from "../src/db";
import { songs } from "../src/db/schema";
import { parseSongContent } from "../src/lib/song-content";
import { buildSongIndex } from "../src/lib/song-index";

/** Recompute every song's stored chords and lyric text. Safe to run again. */
async function main() {
  const db = getDb();
  const rows = await db
    .select({ id: songs.id, title: songs.title, contentJson: songs.contentJson, keySignature: songs.keySignature })
    .from(songs);
  for (const row of rows) {
    const index = buildSongIndex(parseSongContent(row.contentJson), row.keySignature);
    await db.update(songs).set(index).where(eq(songs.id, row.id));
    console.info(`${row.title}: ${index.chords.join(" ")} | ${index.searchText.length} chars of lyrics`);
  }
  console.info(`indexed ${rows.length} songs`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
