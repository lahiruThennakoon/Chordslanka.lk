import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { uploadRateLimits } from "@/db/schema";

/**
 * Failed sign-ins, counted per hour under a key such as an address or an
 * email. Unlike the upload limiter, looking does not count: only a failure
 * does, so a person who gets it right is never slowed down by their past.
 */
function hashKey(key: string): string {
  const salt = process.env.AUTH_SECRET ?? "chordslanka-rate-limit";
  return createHash("sha256").update(`${salt}:attempts:${key}`).digest("hex");
}

function thisHour(): Date {
  const now = new Date();
  now.setMinutes(0, 0, 0);
  return now;
}

export async function tooManyAttempts(db: Db, key: string, limit: number): Promise<boolean> {
  const rows = await db
    .select({ hourWindow: uploadRateLimits.hourWindow, hourCount: uploadRateLimits.hourCount })
    .from(uploadRateLimits)
    .where(eq(uploadRateLimits.ipHash, hashKey(key)))
    .limit(1);
  const row = rows[0];
  return Boolean(row && row.hourWindow.getTime() === thisHour().getTime() && row.hourCount >= limit);
}

export async function recordFailedAttempt(db: Db, key: string): Promise<void> {
  const ipHash = hashKey(key);
  const hourWindow = thisHour();
  const dayWindow = new Date().toISOString().slice(0, 10);
  const rows = await db.select().from(uploadRateLimits).where(eq(uploadRateLimits.ipHash, ipHash)).limit(1);
  const row = rows[0];
  const hourCount = row && row.hourWindow.getTime() === hourWindow.getTime() ? row.hourCount + 1 : 1;
  const dayCount = row && row.dayWindow === dayWindow ? row.dayCount + 1 : 1;
  await db
    .insert(uploadRateLimits)
    .values({ ipHash, hourWindow, hourCount, dayWindow, dayCount })
    .onConflictDoUpdate({
      target: uploadRateLimits.ipHash,
      set: { hourWindow, hourCount, dayWindow, dayCount },
    });
}
