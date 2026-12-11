import { and, count, eq, gte, inArray, lt } from "drizzle-orm";
import type { Db } from "@/db";
import {
  extractionJobs,
  submissionFiles,
  submissions,
} from "@/db/schema";
import { extractLegacyContent } from "@/lib/legacy-extraction/ai-extractor";
import { getBlobStore } from "@/lib/storage";

const DEFAULT_DAILY_CAP = 100;
const MAX_ATTEMPTS = 3;
const BATCH_SIZE = 5;

function startOfUtcDay(): Date {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export function getLegacyDailyCap(): number {
  const raw = process.env.LEGACY_EXTRACTION_DAILY_CAP?.trim();
  const n = raw ? Number.parseInt(raw, 10) : DEFAULT_DAILY_CAP;
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_DAILY_CAP;
}

export async function countLegacyProcessedToday(db: Db): Promise<number> {
  const since = startOfUtcDay();
  const [row] = await db
    .select({ n: count() })
    .from(extractionJobs)
    .where(
      and(
        eq(extractionJobs.status, "succeeded"),
        gte(extractionJobs.completedAt, since),
      ),
    );
  return Number(row?.n ?? 0);
}

export type LegacyExtractionBatchResult = {
  processed: number;
  succeeded: number;
  failed: number;
  skippedCap: boolean;
};

export async function runLegacyExtractionBatch(
  db: Db,
): Promise<LegacyExtractionBatchResult> {
  const dailyCap = getLegacyDailyCap();
  const doneToday = await countLegacyProcessedToday(db);
  if (doneToday >= dailyCap) {
    return { processed: 0, succeeded: 0, failed: 0, skippedCap: true };
  }

  const remaining = dailyCap - doneToday;
  const take = Math.min(BATCH_SIZE, remaining);

  const queued = await db
    .select({ id: extractionJobs.id, submissionId: extractionJobs.submissionId })
    .from(extractionJobs)
    .innerJoin(submissions, eq(extractionJobs.submissionId, submissions.id))
    .where(
      and(
        eq(extractionJobs.status, "queued"),
        eq(submissions.status, "pending"),
        eq(submissions.sourceBadge, "legacy"),
        lt(extractionJobs.attempts, MAX_ATTEMPTS),
      ),
    )
    .orderBy(extractionJobs.createdAt)
    .limit(take);

  const blobs = getBlobStore();
  let succeeded = 0;
  let failed = 0;

  for (const job of queued) {
    const [jobRow] = await db
      .select({ attempts: extractionJobs.attempts })
      .from(extractionJobs)
      .where(eq(extractionJobs.id, job.id))
      .limit(1);
    const nextAttempt = (jobRow?.attempts ?? 0) + 1;

    await db
      .update(extractionJobs)
      .set({
        status: "processing",
        lockedAt: new Date(),
        attempts: nextAttempt,
        updatedAt: new Date(),
      })
      .where(eq(extractionJobs.id, job.id));

    try {
      const subRows = await db
        .select({
          title: submissions.title,
          artistName: submissions.artistName,
        })
        .from(submissions)
        .where(eq(submissions.id, job.submissionId))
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
        .where(eq(submissionFiles.submissionId, job.submissionId))
        .limit(1);
      const fileMeta = fileRows[0];
      if (!fileMeta) throw new Error("Submission file missing");

      const fileBuffer = await blobs.get(fileMeta.storageKey);
      if (!fileBuffer) {
        throw new Error("Submission file bytes missing in storage");
      }

      const extracted = await extractLegacyContent(
        fileBuffer,
        fileMeta.mimeType,
        {
          title: sub.title,
          artistName: sub.artistName,
          originalFilename: fileMeta.originalFilename,
          mimeType: fileMeta.mimeType,
        },
      );

      const preview = extracted.content;
      const extractionNote =
        extracted.mode === "openai"
          ? null
          : `Used stub fallback: ${extracted.reason}`;

      await db
        .update(extractionJobs)
        .set({
          status: "succeeded",
          resultPreview: preview,
          lastError: extractionNote,
          completedAt: new Date(),
          lockedAt: null,
          updatedAt: new Date(),
        })
        .where(eq(extractionJobs.id, job.id));
      succeeded++;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Extraction failed";
      await db
        .update(extractionJobs)
        .set({
          status: nextAttempt >= MAX_ATTEMPTS ? "failed" : "queued",
          lastError: message,
          lockedAt: null,
          updatedAt: new Date(),
        })
        .where(eq(extractionJobs.id, job.id));
      failed++;
    }
  }

  return {
    processed: queued.length,
    succeeded,
    failed,
    skippedCap: false,
  };
}

export async function getLegacyExtractionQueueCounts(db: Db) {
  const rows = await db
    .select({ status: extractionJobs.status, n: count() })
    .from(extractionJobs)
    .where(inArray(extractionJobs.status, ["queued", "processing", "failed"]))
    .groupBy(extractionJobs.status);

  const map = Object.fromEntries(rows.map((r) => [r.status, Number(r.n)]));
  return {
    queued: map.queued ?? 0,
    processing: map.processing ?? 0,
    failed: map.failed ?? 0,
    processedToday: await countLegacyProcessedToday(db),
    dailyCap: getLegacyDailyCap(),
  };
}