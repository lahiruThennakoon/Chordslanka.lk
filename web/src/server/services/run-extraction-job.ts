import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import {
  extractionJobs,
  submissionFiles,
  submissions,
} from "@/db/schema";
import { extractLegacyContent } from "@/lib/legacy-extraction/ai-extractor";
import {
  ExtractionProgress,
  trackExtraction,
} from "@/lib/legacy-extraction/extraction-progress";
import type { SongContent } from "@/lib/song-content";
import { getBlobStore } from "@/lib/storage";

export const MAX_EXTRACTION_ATTEMPTS = 3;

/**
 * Give up before the function's own deadline. A host that kills the process
 * mid-OCR leaves no error behind at all, so the job sits in "processing" with
 * nothing to explain it; failing first turns that into a readable message.
 */
function getExtractionTimeoutMs(): number {
  const raw = process.env.EXTRACTION_TIMEOUT_MS?.trim();
  const n = raw ? Number.parseInt(raw, 10) : 200_000;
  return Number.isFinite(n) && n >= 10_000 ? n : 200_000;
}

async function withTimeout<T>(
  work: Promise<T>,
  ms: number,
  progress: ExtractionProgress,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () =>
            reject(
              new Error(
                `Extraction exceeded ${Math.round(ms / 1000)}s (${progress.describe()})`,
              ),
            ),
          ms,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * A serverless timeout leaves the row in "processing" forever without this.
 * Must stay above the longest route maxDuration, or a second worker will
 * reclaim a job that is still running.
 */
export const STALE_LOCK_MS = 6 * 60 * 1000;

function isStaleLock(lockedAt: Date | null): boolean {
  if (!lockedAt) return true;
  return Date.now() - lockedAt.getTime() > STALE_LOCK_MS;
}

export type RunExtractionJobResult =
  | {
      ok: true;
      status: "succeeded";
      content: SongContent;
      note: string | null;
      transcript: string | null;
    }
  | { ok: false; status: "failed" | "queued"; error: string };

export async function runExtractionJobById(
  db: Db,
  jobId: string,
): Promise<RunExtractionJobResult> {
  const [jobRow] = await db
    .select({
      id: extractionJobs.id,
      submissionId: extractionJobs.submissionId,
      attempts: extractionJobs.attempts,
      status: extractionJobs.status,
      lockedAt: extractionJobs.lockedAt,
    })
    .from(extractionJobs)
    .where(eq(extractionJobs.id, jobId))
    .limit(1);

  if (!jobRow) {
    return { ok: false, status: "failed", error: "Extraction job not found" };
  }

  if (jobRow.status === "processing" && !isStaleLock(jobRow.lockedAt)) {
    return { ok: false, status: "queued", error: "Extraction already running" };
  }

  const nextAttempt = (jobRow.attempts ?? 0) + 1;

  await db
    .update(extractionJobs)
    .set({
      status: "processing",
      lockedAt: new Date(),
      attempts: nextAttempt,
      updatedAt: new Date(),
    })
    .where(eq(extractionJobs.id, jobId));

  const blobs = getBlobStore();

  try {
    const subRows = await db
      .select({
        title: submissions.title,
        artistName: submissions.artistName,
      })
      .from(submissions)
      .where(eq(submissions.id, jobRow.submissionId))
      .limit(1);
    const sub = subRows[0];
    if (!sub) throw new Error("Submission missing");

    const fileRows = await db
      .select({
        storageKey: submissionFiles.storageKey,
        mimeType: submissionFiles.mimeType,
        originalFilename: submissionFiles.originalFilename,
      })
      .from(submissionFiles)
      .where(eq(submissionFiles.submissionId, jobRow.submissionId))
      .limit(1);
    const fileMeta = fileRows[0];
    if (!fileMeta) throw new Error("Submission file missing");

    const fileBuffer = await blobs.get(fileMeta.storageKey);
    if (!fileBuffer) {
      throw new Error("Submission file bytes missing in storage");
    }

    const progress = new ExtractionProgress();
    const extracted = await withTimeout(
      trackExtraction(progress, () =>
        extractLegacyContent(fileBuffer, fileMeta.mimeType, {
          title: sub.title,
          artistName: sub.artistName,
          originalFilename: fileMeta.originalFilename,
          mimeType: fileMeta.mimeType,
        }),
      ),
      getExtractionTimeoutMs(),
      progress,
    );

    const preview = extracted.content;
    const extractionNote =
      extracted.mode === "openai"
        ? `${extracted.ocrMeta ?? "OCR done"} in ${progress.elapsed()}`
        : `Used stub fallback: ${extracted.reason}`;

    await db
      .update(extractionJobs)
      .set({
        status: "succeeded",
        resultPreview: preview,
        ocrTranscript: extracted.transcript,
        lastError: extractionNote,
        completedAt: new Date(),
        lockedAt: null,
        updatedAt: new Date(),
      })
      .where(eq(extractionJobs.id, jobId));

    return {
      ok: true,
      status: "succeeded",
      content: preview,
      note: extractionNote,
      transcript: extracted.transcript,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Extraction failed";
    const finalStatus =
      nextAttempt >= MAX_EXTRACTION_ATTEMPTS ? "failed" : "queued";
    await db
      .update(extractionJobs)
      .set({
        status: finalStatus,
        lastError: message,
        lockedAt: null,
        updatedAt: new Date(),
      })
      .where(eq(extractionJobs.id, jobId));
    return { ok: false, status: finalStatus, error: message };
  }
}

export async function runExtractionForSubmission(
  db: Db,
  submissionId: string,
): Promise<RunExtractionJobResult> {
  const jobId = await ensureExtractionJob(db, submissionId);
  return runExtractionJobById(db, jobId);
}

export async function ensureExtractionJob(
  db: Db,
  submissionId: string,
): Promise<string> {
  const [existing] = await db
    .select({ id: extractionJobs.id })
    .from(extractionJobs)
    .where(eq(extractionJobs.submissionId, submissionId))
    .limit(1);
  if (existing) return existing.id;

  const [created] = await db
    .insert(extractionJobs)
    .values({ submissionId, status: "queued" })
    .returning({ id: extractionJobs.id });
  return created.id;
}