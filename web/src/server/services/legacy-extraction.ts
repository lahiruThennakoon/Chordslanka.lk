import { and, count, eq, gte, inArray, lt } from "drizzle-orm";
import type { Db } from "@/db";
import {
  extractionJobs,
  submissions,
} from "@/db/schema";
import {
  MAX_EXTRACTION_ATTEMPTS,
  runExtractionJobById,
} from "@/server/services/run-extraction-job";

const DEFAULT_DAILY_CAP = 100;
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
        lt(extractionJobs.attempts, MAX_EXTRACTION_ATTEMPTS),
      ),
    )
    .orderBy(extractionJobs.createdAt)
    .limit(take);

  let succeeded = 0;
  let failed = 0;

  for (const job of queued) {
    const result = await runExtractionJobById(db, job.id);
    if (result.ok) succeeded++;
    else failed++;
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