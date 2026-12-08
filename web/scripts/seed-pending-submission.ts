import { loadWebEnv } from "../src/lib/load-env";

loadWebEnv();

import { getDb } from "../src/db";
import { submissionFiles, submissions } from "../src/db/schema";
import { submissionFileKey } from "../src/lib/storage/keys";
import { getBlobStore } from "../src/lib/storage";

async function main() {
  const db = getDb();
  const store = getBlobStore();

  const [sub] = await db
    .insert(submissions)
    .values({
      title: "Test Song (seed)",
      artistName: "Seed Artist",
      contributorName: "Seed Contributor",
      status: "pending",
      sourceBadge: "public",
    })
    .returning({ id: submissions.id });

  const filename = "test-sheet.txt";
  const key = submissionFileKey(sub.id, filename);
  const body = Buffer.from(
    "Placeholder chord sheet for M1 queue testing.\n",
    "utf-8",
  );

  await store.put(key, body, {
    contentType: "text/plain",
    sizeBytes: body.length,
  });

  await db.insert(submissionFiles).values({
    submissionId: sub.id,
    storageKey: key,
    sizeBytes: body.length,
    mimeType: "text/plain",
    originalFilename: filename,
  });

  console.info(`Seeded pending submission: ${sub.id}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});