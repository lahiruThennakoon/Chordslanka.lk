import { createHash } from "node:crypto";
import type { Db } from "@/db";
import { bumpCounter } from "./bump";

export const UPLOAD_HOUR_LIMIT = 5;
export const UPLOAD_DAY_LIMIT = 20;

function hashIp(ip: string): string {
  const salt = process.env.AUTH_SECRET ?? "chordslanka-rate-limit";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

export type RateLimitResult =
  | { ok: true }
  | { ok: false; reason: "hour" | "day" };

/** Counts this request, then says whether the address is still within its allowance. */
export async function checkUploadRateLimit(
  db: Db,
  ip: string,
): Promise<RateLimitResult> {
  const { hourCount, dayCount } = await bumpCounter(db, hashIp(ip));
  if (hourCount > UPLOAD_HOUR_LIMIT) {
    return { ok: false, reason: "hour" };
  }
  if (dayCount > UPLOAD_DAY_LIMIT) {
    return { ok: false, reason: "day" };
  }
  return { ok: true };
}
