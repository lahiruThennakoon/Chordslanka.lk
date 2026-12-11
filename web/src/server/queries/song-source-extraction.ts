import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import {
  extractionJobs,
  submissionFiles,
  submissions,
} from "@/db/schema";
import { isLegacyVisionMime } from "@/lib/legacy-extraction/ai-extractor";
import { parseSongContent } from "@/lib/song-content";

export type SongSourceExtractionContext = {
  submissionId: string;
  originalFilename: string | null;
  mimeType: string | null;
  jobStatus: string | null;
  jobError: string | null;
  previewLineCount: number;
  supportsVision: boolean;
  isPdf: boolean;
  ocrTranscript: string | null;
};

export async function getSongSourceExtraction(
  db: Db,
  songId: string,
): Promise<SongSourceExtractionContext | null> {
  const rows = await db
    .select({
      submissionId: submissions.id,
      originalFilename: submissionFiles.originalFilename,
      mimeType: submissionFiles.mimeType,
      jobStatus: extractionJobs.status,
      jobError: extractionJobs.lastError,
      ocrTranscript: extractionJobs.ocrTranscript,
      resultPreview: extractionJobs.resultPreview,
    })
    .from(submissions)
    .leftJoin(
      submissionFiles,
      eq(submissionFiles.submissionId, submissions.id),
    )
    .leftJoin(
      extractionJobs,
      eq(extractionJobs.submissionId, submissions.id),
    )
    .where(eq(submissions.songId, songId))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const mime = row.mimeType?.toLowerCase() ?? "";
  const preview = row.resultPreview
    ? parseSongContent(row.resultPreview)
    : null;

  return {
    submissionId: row.submissionId,
    originalFilename: row.originalFilename,
    mimeType: row.mimeType,
    jobStatus: row.jobStatus ?? null,
    jobError: row.jobError ?? null,
    previewLineCount: preview?.lines.length ?? 0,
    supportsVision: isLegacyVisionMime(row.mimeType),
    isPdf: mime === "application/pdf" || mime.endsWith("/pdf"),
    ocrTranscript: row.ocrTranscript ?? null,
  };
}