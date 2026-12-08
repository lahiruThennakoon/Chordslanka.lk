import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { submissionFiles, submissions } from "@/db/schema";
import type { BlobStore } from "@/lib/storage/blob-store";

export async function rejectSubmission(
  db: Db,
  blobs: BlobStore,
  submissionId: string,
) {
  const fileRows = await db
    .select()
    .from(submissionFiles)
    .where(eq(submissionFiles.submissionId, submissionId))
    .limit(1);
  const file = fileRows[0];

  const subRows = await db
    .select()
    .from(submissions)
    .where(eq(submissions.id, submissionId))
    .limit(1);
  const submission = subRows[0];
  if (!submission) {
    return { ok: false as const, error: "not_found" };
  }
  if (submission.status !== "pending") {
    return { ok: false as const, error: "not_pending" };
  }

  if (file) {
    await blobs.delete(file.storageKey);
    await db.delete(submissionFiles).where(eq(submissionFiles.id, file.id));
  }
  await db.delete(submissions).where(eq(submissions.id, submissionId));

  return { ok: true as const };
}