"use server";

import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { adminUsers } from "@/db/schema";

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

  const rows = await getDb()
    .select({ email: adminUsers.email })
    .from(adminUsers)
    .where(eq(adminUsers.email, normalized))
    .limit(1);

  if (rows.length === 0) {
    return {
      ok: false,
      reason: "allowlist",
      hint: process.env.ADMIN_SEED_EMAIL?.toLowerCase(),
    };
  }

  return { ok: true };
}