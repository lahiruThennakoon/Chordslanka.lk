import { desc, eq } from "drizzle-orm";
import type { Db } from "@/db";
import { extractionJobs, submissionFiles, submissions } from "@/db/schema";

export type PendingSubmissionRow = {
  id: string;
  title: string;
  artistName: string;
  contributorName: string;
  sourceBadge: "legacy" | "public";
  createdAt: Date;
  hasFile: boolean;
  originalFilename: string | null;
  extractionStatus: string | null;
  extractionError: string | null;
};

export async function listPendingSubmissions(
  db: Db,
): Promise<PendingSubmissionRow[]> {
  const rows = await db
    .select({
      id: submissions.id,
      title: submissions.title,
      artistName: submissions.artistName,
      contributorName: submissions.contributorName,
      sourceBadge: submissions.sourceBadge,
      createdAt: submissions.createdAt,
      originalFilename: submissionFiles.originalFilename,
      extractionStatus: extractionJobs.status,
      extractionError: extractionJobs.lastError,
    })
    .from(submissions)
    .leftJoin(
      submissionFiles,
      eq(submissions.id, submissionFiles.submissionId),
    )
    .leftJoin(
      extractionJobs,
      eq(submissions.id, extractionJobs.submissionId),
    )
    .where(eq(submissions.status, "pending"))
    .orderBy(desc(submissions.createdAt));

  return rows.map((row) => ({
    ...row,
    hasFile: row.originalFilename != null,
    originalFilename: row.originalFilename ?? null,
    extractionStatus: row.extractionStatus ?? null,
    extractionError: row.extractionError ?? null,
  }));
}