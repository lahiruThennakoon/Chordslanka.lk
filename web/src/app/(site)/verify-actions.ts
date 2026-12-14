"use server";

import { getDb } from "@/db";
import { countAttempt } from "@/lib/rate-limit/attempts";
import { withDbRetry } from "@/server/db-retry";
import { sendVerificationLink } from "@/server/email-verification";
import { getCurrentMember } from "@/server/member-session";

const EMAILS_PER_HOUR = 3;

export type ResendResult = "sent" | "wait" | "failed";

/** Send the signed-in member a fresh "confirm your email" link. */
export async function resendVerificationAction(): Promise<ResendResult> {
  try {
    const db = getDb();
    const member = await getCurrentMember(db);
    if (!member) return "failed";
    if (member.emailVerified) return "sent";
    const asks = await withDbRetry(() => countAttempt(db, `verify-email:${member.id}`));
    if (asks > EMAILS_PER_HOUR) return "wait";
    return (await sendVerificationLink(db, member.id, member.email)) ? "sent" : "failed";
  } catch (error) {
    console.error("[account] sending the confirmation link failed:", error);
    return "failed";
  }
}
