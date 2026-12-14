"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/db";
import { adminUsers } from "@/db/schema";
import { clientIpFrom } from "@/lib/http/client-ip";
import { countAttempt } from "@/lib/rate-limit/attempts";

/** Anyone can call this, so one address gets only a few asks an hour. */
const ASKS_PER_HOUR = 10;

export type AllowlistResult =
  | { ok: true }
  | { ok: false; reason: "allowlist"; hint?: string };

export async function verifyAdminAllowlist(
  email: string,
): Promise<AllowlistResult> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) {
    return { ok: false, reason: "allowlist" };
  }

  const db = getDb();
  const asks = await countAttempt(db, `admin-signin:${clientIpFrom(await headers())}`);
  if (asks > ASKS_PER_HOUR) {
    return { ok: false, reason: "allowlist" };
  }

  const rows = await db
    .select({ email: adminUsers.email })
    .from(adminUsers)
    .where(eq(adminUsers.email, normalized))
    .limit(1);

  if (rows.length === 0) {
    return {
      ok: false,
      reason: "allowlist",
      // Never tell a stranger on the live site which address is the admin's.
      hint:
        process.env.NODE_ENV === "production" ? undefined : process.env.ADMIN_SEED_EMAIL?.toLowerCase(),
    };
  }

  return { ok: true };
}