import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { uploadRateLimits } from "@/db/schema";

export const UPLOAD_HOUR_LIMIT = 5;
export const UPLOAD_DAY_LIMIT = 20;

function hashIp(ip: string): string {
  const salt = process.env.AUTH_SECRET ?? "chordslanka-rate-limit";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

function currentHourWindow(): Date {
  const d = new Date();
  d.setMinutes(0, 0, 0);
  return d;
}

function currentDayWindow(): string {
  return new Date().toISOString().slice(0, 10);
}

export type RateLimitResult =
  | { ok: true }
  | { ok: false; reason: "hour" | "day" };

export async function checkUploadRateLimit(
  db: Db,
  ip: string,
): Promise<RateLimitResult> {
  const ipHash = hashIp(ip);
  const hourWindow = currentHourWindow();
  const dayWindow = currentDayWindow();

  const existing = await db
    .select()
    .from(uploadRateLimits)
    .where(eq(uploadRateLimits.ipHash, ipHash))
    .limit(1);

  const row = existing[0];
  let hourCount = 1;
  let dayCount = 1;

  if (row) {
    const sameHour =
      row.hourWindow.getTime() === hourWindow.getTime();
    const sameDay = row.dayWindow === dayWindow;
    hourCount = sameHour ? row.hourCount + 1 : 1;
    dayCount = sameDay ? row.dayCount + 1 : 1;
  }

  if (hourCount > UPLOAD_HOUR_LIMIT) {
    return { ok: false, reason: "hour" };
  }
  if (dayCount > UPLOAD_DAY_LIMIT) {
    return { ok: false, reason: "day" };
  }

  await db
    .insert(uploadRateLimits)
    .values({
      ipHash,
      hourWindow,
      hourCount,
      dayWindow,
      dayCount,
    })
    .onConflictDoUpdate({
      target: uploadRateLimits.ipHash,
      set: {
        hourWindow,
        hourCount,
        dayWindow,
        dayCount,
      },
    });

  return { ok: true };
}