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
import { submissionFiles, submissions } from "../src/db/schema";
import { getBlobStore } from "../src/lib/storage";
import { extractLegacyContent } from "../src/lib/legacy-extraction/ai-extractor";
import { runExtractionForSubmission } from "../src/server/services/run-extraction-job";

/**
 * Runs the same extraction the admin button triggers. Read-only by default;
 * pass --write to store the result exactly as the deployed app would.
 */
async function main() {
  const needle = process.argv[2] ?? "babareku";
  const write = process.argv.includes("--write");
  const db = getDb();

  const [sub] = await db
    .select({
      id: submissions.id,
      title: submissions.title,
      artistName: submissions.artistName,
    })
    .from(submissions)
    .where(ilike(submissions.title, `%${needle}%`))
    .limit(1);

  if (!sub) throw new Error(`No submission matching "${needle}"`);

  if (write) {
    const job = await runExtractionForSubmission(db, sub.id);
    console.info(JSON.stringify({ ...job, content: undefined }, null, 2));
    if (job.ok) {
      console.info(`\nstored ${job.content.lines.length} line(s)`);
    }
    process.exit(job.ok ? 0 : 1);
  }

  const [file] = await db
    .select({
      storageKey: submissionFiles.storageKey,
      mimeType: submissionFiles.mimeType,
      originalFilename: submissionFiles.originalFilename,
    })
    .from(submissionFiles)
    .where(eq(submissionFiles.submissionId, sub.id))
    .limit(1);

  if (!file) throw new Error("Submission has no file");

  const bytes = await getBlobStore().get(file.storageKey);
  if (!bytes) throw new Error("Blob bytes missing");

  const started = Date.now();
  const result = await extractLegacyContent(bytes, file.mimeType, {
    title: sub.title,
    artistName: sub.artistName,
    originalFilename: file.originalFilename,
    mimeType: file.mimeType,
  });
  const elapsed = Date.now() - started;

  console.info(`mode: ${result.mode}`);
  console.info(`note: ${"ocrMeta" in result ? result.ocrMeta : "-"}`);
  console.info(`took: ${elapsed}ms`);
  console.info(`lines: ${result.content.lines.length}`);
  console.info("\n--- transcript ---\n");
  console.info(result.transcript ?? "(none)");
  console.info("\n--- parsed lines ---\n");
  for (const line of result.content.lines) {
    if (line.chords) console.info(line.chords);
    console.info(line.lyric);
  }

  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});