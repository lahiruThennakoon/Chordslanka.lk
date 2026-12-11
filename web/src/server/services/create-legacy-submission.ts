import type { Db } from "@/db";
import { extractionJobs, submissionFiles, submissions } from "@/db/schema";
import type { BlobStore } from "@/lib/storage/blob-store";
import { submissionFileKey } from "@/lib/storage/keys";

import { LEGACY_CONTRIBUTOR_NAME } from "@/lib/legacy-import";

export type CreateLegacySubmissionInput = {
  title: string;
  artist: string;
  contributorName?: string;
  file: {
    buffer: Buffer;
    mimeType: string;
    originalFilename: string;
    sizeBytes: number;
  };
};

export async function createLegacySubmission(
  db: Db,
  blobs: BlobStore,
  input: CreateLegacySubmissionInput,
) {
  const [sub] = await db
    .insert(submissions)
    .values({
      title: input.title,
      artistName: input.artist,
      contributorName: input.contributorName?.trim() || LEGACY_CONTRIBUTOR_NAME,
      status: "pending",
      sourceBadge: "legacy",
    })
    .returning({ id: submissions.id });

  const filename =
    input.file.originalFilename.replace(/[/\\]/g, "_") || "legacy.bin";
  const storageKey = submissionFileKey(sub.id, filename);

  await blobs.put(storageKey, input.file.buffer, {
    contentType: input.file.mimeType,
    sizeBytes: input.file.sizeBytes,
  });

  await db.insert(submissionFiles).values({
    submissionId: sub.id,
    storageKey,
    sizeBytes: input.file.sizeBytes,
    mimeType: input.file.mimeType,
    originalFilename: filename,
  });

  await db.insert(extractionJobs).values({
    submissionId: sub.id,
    status: "queued",
  });

  return { submissionId: sub.id };
}