"use server";

import { eq } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { CATALOG_TAG } from "@/server/queries/cached";
import { auth } from "@/auth";
import { getDb } from "@/db";
import { submissions } from "@/db/schema";
import { logAdminAction } from "@/lib/audit/log";
import { getBlobStore } from "@/lib/storage";
import { approveSubmission } from "@/server/services/approve-submission";
import { findPublishedDuplicate } from "@/server/services/duplicate-warning";
import { rejectSubmission } from "@/server/services/reject-submission";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.email) {
    return { session: null };
  }
  return { session };
}

export async function getDuplicateWarning(submissionId: string) {
  const { session } = await requireAdmin();
  if (!session) return { ok: false as const, error: "unauthorized" as const };

  const db = getDb();
  const sub = await db
    .select()
    .from(submissions)
    .where(eq(submissions.id, submissionId))
    .limit(1);
  if (!sub[0]) return { ok: false as const, error: "not_found" as const };

  const duplicate = await findPublishedDuplicate(
    db,
    sub[0].title,
    sub[0].artistName,
  );
  if (!duplicate) return { ok: true as const, duplicate: null };
  return {
    ok: true as const,
    duplicate: {
      existingSongId: duplicate.id,
      existingTitle: duplicate.title,
    },
  };
}

export async function approveSubmissionAction(
  submissionId: string,
  ackDuplicate = false,
) {
  const { session } = await requireAdmin();
  if (!session) return { ok: false as const, error: "unauthorized" as const };

  const result = await approveSubmission(getDb(), submissionId, {
    ackDuplicate,
  });

  if (result.ok) {
    logAdminAction("approve", {
      submissionId,
      songId: result.songId,
      by: session.user!.email,
    });
    revalidatePath("/admin/queue");
    // The home page and the lists are kept ready-made; this has them rebuilt.
    revalidateTag(CATALOG_TAG, "max");
    return { ok: true as const, songId: result.songId };
  }

  return result;
}

export async function rejectSubmissionAction(submissionId: string) {
  const { session } = await requireAdmin();
  if (!session) return { ok: false as const, error: "unauthorized" as const };

  const result = await rejectSubmission(
    getDb(),
    getBlobStore(),
    submissionId,
  );

  if (result.ok) {
    logAdminAction("reject", {
      submissionId,
      by: session.user!.email,
    });
    revalidatePath("/admin/queue");
    return { ok: true as const };
  }

  return result;
}