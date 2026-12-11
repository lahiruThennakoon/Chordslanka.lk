import { loadWebEnv } from "../src/lib/load-env";

loadWebEnv();

const dbNameOverride = process.env.DIAGNOSE_DB_NAME?.trim();
if (dbNameOverride && process.env.DATABASE_URL) {
  const url = new URL(process.env.DATABASE_URL);
  url.pathname = `/${dbNameOverride}`;
  process.env.DATABASE_URL = url.toString();
}

import { eq, ilike } from "drizzle-orm";
import { getDb } from "../src/db";
import { extractionJobs, songs, submissions } from "../src/db/schema";
import { parseMonospaceChordSheet } from "../src/lib/legacy-extraction/parse-monospace-chord-sheet";
import { parseSongContent, type SongLine } from "../src/lib/song-content";

/**
 * Songs saved before the chord columns were preserved hold collapsed chord
 * strings. The stored OCR transcript still has the spacing, so copy it back
 * into the saved rows and leave every lyric, divider and hand correction as is.
 *
 * Read-only by default; pass --apply to write.
 */
function collapse(chords: string): string {
  return chords.replace(/\s+/g, " ").trim();
}

async function main() {
  const needle = process.argv[2] ?? "babareku";
  const apply = process.argv.includes("--apply");
  const db = getDb();

  const [row] = await db
    .select({
      songId: songs.id,
      title: songs.title,
      contentJson: songs.contentJson,
      transcript: extractionJobs.ocrTranscript,
    })
    .from(songs)
    .innerJoin(submissions, eq(submissions.songId, songs.id))
    .innerJoin(extractionJobs, eq(extractionJobs.submissionId, submissions.id))
    .where(ilike(songs.title, `%${needle}%`))
    .limit(1);

  if (!row) throw new Error(`No song matching "${needle}"`);
  if (!row.transcript) throw new Error(`No stored transcript for "${row.title}"`);

  const saved = parseSongContent(row.contentJson);
  const fresh = parseMonospaceChordSheet(row.transcript);

  const savedChordRows = saved.lines.filter((l) => l.chords?.trim());
  const freshChords = fresh.lines
    .filter((l) => l.chords?.trim())
    .map((l) => l.chords!);

  // The transcript can hold rows the editor dropped, so walk forward to the
  // next chord row that matches once whitespace is ignored rather than
  // assuming the two lists line up one to one.
  let cursor = 0;
  let changed = 0;
  const skipped: string[] = [];
  const lines: SongLine[] = saved.lines.map((line) => {
    if (!line.chords?.trim()) return line;
    const wanted = collapse(line.chords);
    let found = -1;
    for (let i = cursor; i < freshChords.length; i++) {
      if (collapse(freshChords[i]!) === wanted) {
        found = i;
        break;
      }
    }
    if (found === -1) {
      throw new Error(
        `No transcript chord row matches "${wanted}"; refusing to overwrite.`,
      );
    }
    for (let i = cursor; i < found; i++) skipped.push(collapse(freshChords[i]!));
    cursor = found + 1;
    const chords = freshChords[found]!;
    if (chords !== line.chords) changed++;
    return { ...line, chords };
  });

  console.info(`${row.title}: ${changed} of ${savedChordRows.length} chord rows respaced`);
  if (skipped.length > 0) {
    console.info(`skipped transcript rows: ${skipped.join(" / ")}`);
  }
  for (const line of lines.slice(0, 40)) {
    if (line.chords?.trim()) console.info(`  ${line.chords.replace(/ /g, "\u00b7")}`);
  }

  if (!apply) {
    console.info("\nDry run. Pass --apply to write.");
    return;
  }

  await db
    .update(songs)
    .set({ contentJson: { version: 1, lines }, updatedAt: new Date() })
    .where(eq(songs.id, row.songId));
  console.info("\nWritten.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
