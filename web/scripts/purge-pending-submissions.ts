import { loadWebEnv } from "../src/lib/load-env";

loadWebEnv();

const dbNameOverride = process.env.DIAGNOSE_DB_NAME?.trim();
if (dbNameOverride && process.env.DATABASE_URL) {
  const url = new URL(process.env.DATABASE_URL);
  url.pathname = `/${dbNameOverride}`;
  process.env.DATABASE_URL = url.toString();
}

import { and, eq, inArray, isNotNull } from "drizzle-orm";
import { getDb } from "../src/db";
import { blobObjects, submissionFiles, submissions } from "../src/db/schema";

/**
 * Drop a bad import batch: every pending submission, its extraction job and
 * its stored bytes. Submission rows cascade to files and jobs, but blobs are
 * keyed by text with no foreign key, so they have to go first and by hand.
 *
 * Read-only by default; pass --apply to delete.
 */
async function main() {
  const apply = process.argv.includes("--apply");
  const db = getDb();

  const doomed = await db
    .select({ id: submissions.id, title: submissions.title })
    .from(submissions)
    .where(eq(submissions.status, "pending"));

  if (doomed.length === 0) {
    console.info("No pending submissions.");
    return;
  }

  // Refuse to touch anything a reviewer already turned into a song.
  const linked = await db
    .select({ id: submissions.id })
    .from(submissions)
    .where(and(eq(submissions.status, "pending"), isNotNull(submissions.songId)));
  if (linked.length > 0) {
    throw new Error(
      `${linked.length} pending submission(s) are linked to a song; refusing to delete.`,
    );
  }

  const ids = doomed.map((row) => row.id);
  const files = await db
    .select({ storageKey: submissionFiles.storageKey })
    .from(submissionFiles)
    .where(inArray(submissionFiles.submissionId, ids));

  console.info(`${doomed.length} pending submission(s), ${files.length} file(s)`);
  for (const row of doomed.slice(0, 10)) console.info(`  ${row.title}`);
  if (doomed.length > 10) console.info(`  … and ${doomed.length - 10} more`);

  if (!apply) {
    console.info("\nDry run. Pass --apply to delete.");
    return;
  }

  const keys = files.map((f) => f.storageKey);
  if (keys.length > 0) {
    await db.delete(blobObjects).where(inArray(blobObjects.key, keys));
  }
  await db.delete(submissions).where(inArray(submissions.id, ids));

  console.info(`\nDeleted ${doomed.length} submission(s) and ${keys.length} blob(s).`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
