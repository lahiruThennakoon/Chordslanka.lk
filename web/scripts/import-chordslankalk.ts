import { loadWebEnv } from "../src/lib/load-env";

loadWebEnv();

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { getDb, type Db } from "../src/db";
import { songs } from "../src/db/schema";
import { buildSongIndex } from "../src/lib/song-index";
import {
  parseChordslankalkSong,
  type ImportedSong,
} from "../src/lib/site-import/parse-chordslankalk";
import { linkSongArtist } from "../src/server/services/link-song-artist";

const ORIGIN = "https://chordslankalk.com";
const SITEMAP = `${ORIGIN}/sitemap.xml`;
const CACHE = path.join(process.cwd(), ".scrape", "pages");
/** The site is small and self-hosted; stay well under a browser tab's load. */
const CONCURRENCY = 4;
const RETRIES = 3;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchText(url: string): Promise<string> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= RETRIES; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { "user-agent": "chordslanka-migration (own-site export)" },
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.text();
    } catch (error) {
      lastError = error;
      await sleep(attempt * 1000);
    }
  }
  throw new Error(`${url}: ${String(lastError)}`);
}

async function songIds(): Promise<string[]> {
  const xml = await fetchText(SITEMAP);
  const ids = new Set<string>();
  for (const match of xml.matchAll(/song_view\.php\?song_id=(\d+)/g)) {
    ids.add(match[1]!);
  }
  return [...ids].sort((a, b) => Number(a) - Number(b));
}

function cachePath(id: string): string {
  return path.join(CACHE, `${id}.html`);
}

/** Download every song page that is not already on disk, so the run resumes. */
async function download(): Promise<void> {
  mkdirSync(CACHE, { recursive: true });
  const ids = await songIds();
  const missing = ids.filter((id) => !existsSync(cachePath(id)));
  console.info(`sitemap: ${ids.length} songs, ${missing.length} to fetch`);

  let done = 0;
  let failed = 0;
  const queue = [...missing];

  async function worker(): Promise<void> {
    for (;;) {
      const id = queue.shift();
      if (!id) return;
      try {
        const html = await fetchText(`${ORIGIN}/song_view.php?song_id=${id}`);
        writeFileSync(cachePath(id), html, "utf8");
      } catch (error) {
        failed++;
        console.error(`song ${id}: ${String(error)}`);
      }
      done++;
      if (done % 100 === 0) {
        console.info(`  fetched ${done}/${missing.length}`);
      }
      await sleep(120);
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  console.info(`fetched ${done - failed}, failed ${failed}`);
}

function cachedSongs(): { id: string; song: ImportedSong | null }[] {
  if (!existsSync(CACHE)) return [];
  return readdirSync(CACHE)
    .filter((name) => name.endsWith(".html"))
    .sort((a, b) => Number.parseInt(a, 10) - Number.parseInt(b, 10))
    .map((name) => ({
      id: name.replace(/\.html$/, ""),
      song: parseChordslankalkSong(readFileSync(path.join(CACHE, name), "utf8")),
    }));
}

async function upsert(db: Db, song: ImportedSong): Promise<"inserted" | "updated"> {
  const content = { version: 1 as const, lines: song.lines };
  const index = buildSongIndex(content, song.keySignature);
  const values = {
    sourceId: song.sourceId,
    title: song.title,
    status: "published" as const,
    source: "legacy" as const,
    contributorName: song.contributorName,
    artistDisplayName: song.artist,
    contentJson: content,
    keySignature: song.keySignature,
    beat: song.beat,
    capo: song.capo,
    chords: index.chords,
    searchText: index.searchText,
    updatedAt: new Date(),
  };

  const existing = await db
    .select({ id: songs.id })
    .from(songs)
    .where(eq(songs.sourceId, song.sourceId))
    .limit(1);

  if (existing[0]) {
    await db.update(songs).set(values).where(eq(songs.id, existing[0].id));
    return "updated";
  }

  const [created] = await db.insert(songs).values(values).returning({ id: songs.id });
  if (song.artist) await linkSongArtist(db, created!.id, song.artist);
  return "inserted";
}

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");

  if (process.argv.includes("--fetch")) {
    await download();
  }

  const cached = cachedSongs();
  if (cached.length === 0) {
    console.info("No cached pages. Run with --fetch first.");
    process.exit(0);
  }

  const parsed = cached.filter((entry) => entry.song);
  const unparsed = cached.filter((entry) => !entry.song);
  const empty = parsed.filter((entry) => entry.song!.lines.length === 0);
  const noChords = parsed.filter((entry) =>
    entry.song!.lines.every((line) => !line.chords),
  );

  console.info(
    [
      `cached pages:   ${cached.length}`,
      `parsed:         ${parsed.length}`,
      `unparseable:    ${unparsed.length}`,
      `empty sheet:    ${empty.length}`,
      `no chords:      ${noChords.length}`,
    ].join("\n"),
  );
  if (unparsed.length > 0) {
    console.info(`  unparseable ids: ${unparsed.slice(0, 10).map((e) => e.id).join(", ")}`);
  }

  if (!apply) {
    const sample = parsed[0]?.song;
    if (sample) {
      console.info(
        `\nsample: ${sample.title} — ${sample.artist} (key ${sample.keySignature}, ${sample.lines.length} lines)`,
      );
    }
    console.info("\nDry run. Pass --apply to write these songs to the database.");
    process.exit(0);
  }

  const db = getDb();
  let inserted = 0;
  let updated = 0;
  let failed = 0;

  for (const entry of parsed) {
    try {
      const result = await upsert(db, entry.song!);
      if (result === "inserted") inserted++;
      else updated++;
    } catch (error) {
      failed++;
      console.error(`song ${entry.id}: ${String(error)}`);
    }
    if ((inserted + updated + failed) % 100 === 0) {
      console.info(`  wrote ${inserted + updated + failed}/${parsed.length}`);
    }
  }

  console.info(`\ninserted ${inserted}, updated ${updated}, failed ${failed}`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
