import { loadWebEnv } from "../src/lib/load-env";

loadWebEnv();

const dbNameOverride = process.env.DIAGNOSE_DB_NAME?.trim();
if (dbNameOverride && process.env.DATABASE_URL) {
  const url = new URL(process.env.DATABASE_URL);
  url.pathname = `/${dbNameOverride}`;
  process.env.DATABASE_URL = url.toString();
}

import { count } from "drizzle-orm";
import { getDb } from "../src/db";
import {
  blobObjects,
  extractionJobs,
  persons,
  songPersons,
  songs,
  submissionFiles,
  submissions,
} from "../src/db/schema";

/**
 * Wipe every song, submission and stored file for a clean re-import. Admin
 * accounts, sessions and rate-limit rows are left alone.
 *
 * Read-only by default; pass --apply to delete, and --artists to drop the
 * person records too.
 */
async function main() {
  const apply = process.argv.includes("--apply");
  const dropArtists = process.argv.includes("--artists");
  const db = getDb();

  const counts = {
    songs: (await db.select({ n: count() }).from(songs))[0]?.n ?? 0,
    submissions: (await db.select({ n: count() }).from(submissions))[0]?.n ?? 0,
    jobs: (await db.select({ n: count() }).from(extractionJobs))[0]?.n ?? 0,
    files: (await db.select({ n: count() }).from(submissionFiles))[0]?.n ?? 0,
    blobs: (await db.select({ n: count() }).from(blobObjects))[0]?.n ?? 0,
    songPersons: (await db.select({ n: count() }).from(songPersons))[0]?.n ?? 0,
    persons: (await db.select({ n: count() }).from(persons))[0]?.n ?? 0,
  };

  console.info(JSON.stringify(counts, null, 2));

  if (!apply) {
    console.info("\nDry run. Pass --apply to delete.");
    return;
  }

  // Children first: submissions.song_id and the join table both point inward,
  // and blobs are keyed by text with no foreign key at all.
  await db.delete(blobObjects);
  await db.delete(extractionJobs);
  await db.delete(submissionFiles);
  await db.delete(submissions);
  await db.delete(songPersons);
  await db.delete(songs);
  if (dropArtists) await db.delete(persons);

  console.info("\nDeleted.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
