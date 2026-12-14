import { createHash, timingSafeEqual } from "node:crypto";
import { lt } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { memberSessions } from "@/db/schema";
import { purgeStaleCounters } from "@/lib/rate-limit/bump";
import { runLegacyExtractionBatch } from "@/server/services/legacy-extraction";

/** Sinhala OCR runs for seconds per page; the default timeout kills it. */
export const maxDuration = 300;

/** Compared in constant time, so the answer's timing says nothing about the secret. */
function sameSecret(given: string | null, expected: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(given ?? ""), digest(expected));
}

/** Housekeeping that rides along with the cron: old counters and expired sign-ins. */
async function tidy(db: ReturnType<typeof getDb>): Promise<void> {
  try {
    await purgeStaleCounters(db);
    await db.delete(memberSessions).where(lt(memberSessions.expiresAt, new Date()));
  } catch (error) {
    console.error("[cron] tidy failed:", error);
  }
}

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const secret = process.env.CRON_SECRET?.trim();
  if (secret) {
    if (!sameSecret(authHeader, `Bearer ${secret}`)) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
  } else if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "CRON_SECRET not configured" },
      { status: 503 },
    );
  }

  const db = getDb();
  await tidy(db);
  const result = await runLegacyExtractionBatch(db);
  return NextResponse.json({ ok: true, ...result });
}