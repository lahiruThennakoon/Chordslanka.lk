import { loadWebEnv } from "../src/lib/load-env";

loadWebEnv();

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { eq, isNotNull, sql } from "drizzle-orm";
import { getDb, type Db } from "../src/db";
import { persons, songPersons, songs } from "../src/db/schema";
import { stripCapoNotes } from "../src/lib/capo-notes";
import { normalizeName } from "../src/lib/normalize-name";
import { buildSongIndex } from "../src/lib/song-index";
import {
  parseChordslankalkSong,
  type ImportedSong,
} from "../src/lib/site-import/parse-chordslankalk";

const ORIGIN = "https://chordslankalk.com";
const SITEMAP = `${ORIGIN}/sitemap.xml`;
const CACHE = path.join(process.cwd(), ".scrape", "pages");
/** The site is small and self-hosted; stay well under a browser tab's load. */
const CONCURRENCY = 4;
const RETRIES = 3;
/** Rows per statement. Large enough to matter, small enough to stay well
 *  inside the driver's request size limit. */
const CHUNK = 100;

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

function songRow(song: ImportedSong) {
  // The old site typed capo advice into the sheet; here the page offers a capo selector.
  const content = { version: 1 as const, lines: stripCapoNotes(song.lines) };
  const index = buildSongIndex(content, song.keySignature);
  return {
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
}

function chunks<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/**
 * Write every song in as few round trips as the driver allows. One statement
 * per song costs minutes over an HTTP database connection, so the rows go up
 * in batches and the artists are reconciled once at the end.
 */
async function writeSongs(db: Db, imported: ImportedSong[]): Promise<number> {
  let written = 0;

  for (const batch of chunks(imported.map(songRow), CHUNK)) {
    await db
      .insert(songs)
      .values(batch)
      .onConflictDoUpdate({
        target: songs.sourceId,
        set: {
          title: sql`excluded.title`,
          status: sql`excluded.status`,
          source: sql`excluded.source`,
          // The contributor is not refreshed: it is set by hand on this site,
          // and a re-import must not put the old site's name back.
          artistDisplayName: sql`excluded.artist_display_name`,
          contentJson: sql`excluded.content_json`,
          keySignature: sql`excluded.key_signature`,
          beat: sql`excluded.beat`,
          capo: sql`excluded.capo`,
          chords: sql`excluded.chords`,
          searchText: sql`excluded.search_text`,
          updatedAt: sql`excluded.updated_at`,
        },
      });
    written += batch.length;
    console.info(`  songs ${written}/${imported.length}`);
  }

  return written;
}

/** Create any missing artists, attach them, then recount from the links. */
async function writeArtists(db: Db, imported: ImportedSong[]): Promise<number> {
  const byNormalized = new Map<string, string>();
  for (const song of imported) {
    const name = song.artist?.trim();
    if (name) byNormalized.set(normalizeName(name), name);
  }
  if (byNormalized.size === 0) return 0;

  for (const batch of chunks([...byNormalized], CHUNK)) {
    await db
      .insert(persons)
      .values(
        batch.map(([normalized, displayName]) => ({
          displayName,
          normalizedName: normalized,
          role: "artist" as const,
        })),
      )
      .onConflictDoNothing();
  }

  const artistRows = await db
    .select({ id: persons.id, normalizedName: persons.normalizedName })
    .from(persons)
    .where(eq(persons.role, "artist"));
  const artistId = new Map(artistRows.map((row) => [row.normalizedName, row.id]));

  const songRows = await db
    .select({ id: songs.id, sourceId: songs.sourceId })
    .from(songs)
    .where(isNotNull(songs.sourceId));
  const songId = new Map(songRows.map((row) => [row.sourceId!, row.id]));

  const links = imported.flatMap((song) => {
    const name = song.artist?.trim();
    const person = name ? artistId.get(normalizeName(name)) : undefined;
    const id = songId.get(song.sourceId);
    return person && id
      ? [{ songId: id, personId: person, role: "artist" as const }]
      : [];
  });

  for (const batch of chunks(links, CHUNK)) {
    await db.insert(songPersons).values(batch).onConflictDoNothing();
  }

  // songCount is maintained one-at-a-time elsewhere; derive it here instead of
  // incrementing, so a re-import cannot inflate it.
  await db.execute(sql`
    update persons set song_count = coalesce(counted.n, 0)
    from (select person_id, count(*) as n from song_persons group by person_id) as counted
    where persons.id = counted.person_id
  `);

  return links.length;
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
  const imported = parsed.map((entry) => entry.song!);
  const written = await writeSongs(db, imported);
  const links = await writeArtists(db, imported);

  console.info(`\nwrote ${written} songs, ${links} artist links`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
