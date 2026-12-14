import { createHash } from "node:crypto";
import type { Db } from "@/db";
import { bumpCounter } from "./bump";

/**
 * Tries counted per hour under a key such as an address or an email. Each try
 * is counted before it is judged, in one statement, so a burst of guesses
 * sent at the same moment cannot all be let through on the old count.
 */
function hashKey(key: string): string {
  const salt = process.env.AUTH_SECRET ?? "chordslanka-rate-limit";
  return createHash("sha256").update(`${salt}:attempts:${key}`).digest("hex");
}

/** Count this try and return how many there have been this hour, this one included. */
export async function countAttempt(db: Db, key: string): Promise<number> {
  return (await bumpCounter(db, hashKey(key))).hourCount;
}
