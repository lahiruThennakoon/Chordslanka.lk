"use server";

import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/db";
import { memberPasswordResets, memberSessions, members } from "@/db/schema";
import { clientIpFrom } from "@/lib/http/client-ip";
import { MIN_PASSWORD_LENGTH, normalizeEmail } from "@/lib/member-input";
import { hashPassword } from "@/lib/member-password";
import { countAttempt } from "@/lib/rate-limit/attempts";
import { siteUrl } from "@/lib/site-url";
import { withDbRetry } from "@/server/db-retry";
import { sendPasswordResetEmail } from "@/server/member-mail";
import { startMemberSession } from "@/server/member-session";

export type PasswordFormState =
  | { status: "idle" }
  | { status: "ok" }
  | { status: "error"; message: string };

const OK: PasswordFormState = { status: "ok" };
const failed = (message: string): PasswordFormState => ({ status: "error", message });

const LINK_MINUTES = 60;
/** Reset emails allowed in an hour: asked for from one address, and sent to one inbox. */
const ASKS_PER_ADDRESS = 5;
const EMAILS_PER_INBOX = 3;
const TRIES_PER_ADDRESS = 20;
const MAX_PASSWORD_LENGTH = 200;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/**
 * Email a reset link, if the address has an account. The answer is the same
 * whether it does or not, so this cannot be used to find out who has one.
 */
export async function requestPasswordResetAction(
  _previous: PasswordFormState,
  form: FormData,
): Promise<PasswordFormState> {
  const email = normalizeEmail(form.get("email"));
  if (!email) return failed("That does not look like an email address.");

  try {
    const db = getDb();
    const address = clientIpFrom(await headers());
    if ((await countAttempt(db, `reset-ask:${address}`)) > ASKS_PER_ADDRESS) {
      return failed("Too many requests from here. Try again in an hour.");
    }
    // Past the limit for one inbox nothing more is sent, and nothing is said.
    if ((await countAttempt(db, `reset-email:${email}`)) > EMAILS_PER_INBOX) return OK;

    const rows = await withDbRetry(() =>
      db.select({ id: members.id }).from(members).where(eq(members.email, email)).limit(1),
    );
    const member = rows[0];
    if (!member) return OK;

    const token = randomBytes(32).toString("base64url");
    // One live link per member: asking again cancels the earlier one.
    await withDbRetry(() => db.delete(memberPasswordResets).where(eq(memberPasswordResets.memberId, member.id)));
    await withDbRetry(() =>
      db.insert(memberPasswordResets).values({
        tokenHash: hashToken(token),
        memberId: member.id,
        expiresAt: new Date(Date.now() + LINK_MINUTES * 60 * 1000),
      }),
    );
    await sendPasswordResetEmail(email, `${siteUrl}/reset-password?token=${token}`);
    return OK;
  } catch (error) {
    console.error("[account] password reset request failed:", error);
    return failed("That did not work. Try again in a moment.");
  }
}

/** Set a new password with the link from the email, and sign in. Every other device is signed out. */
export async function resetPasswordAction(
  _previous: PasswordFormState,
  form: FormData,
): Promise<PasswordFormState> {
  const token = String(form.get("token") ?? "");
  const password = String(form.get("password") ?? "");
  if (password.length < MIN_PASSWORD_LENGTH) {
    return failed(`Use a password of at least ${MIN_PASSWORD_LENGTH} characters.`);
  }
  if (password.length > MAX_PASSWORD_LENGTH) return failed("That password is too long.");
  const expired = failed("This link has expired or was already used. Ask for a new one.");
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return expired;

  try {
    const db = getDb();
    const address = clientIpFrom(await headers());
    if ((await countAttempt(db, `reset-try:${address}`)) > TRIES_PER_ADDRESS) {
      return failed("Too many tries from here. Try again in an hour.");
    }

    // Taking the link out is the check: it can only ever be used once.
    const used = await withDbRetry(() =>
      db
        .delete(memberPasswordResets)
        .where(and(eq(memberPasswordResets.tokenHash, hashToken(token)), gt(memberPasswordResets.expiresAt, new Date())))
        .returning({ memberId: memberPasswordResets.memberId }),
    );
    const memberId = used[0]?.memberId;
    if (!memberId) return expired;

    const passwordHash = await hashPassword(password);
    await withDbRetry(() => // Only someone who can read the inbox gets this far, so the address is theirs.
      db.update(members).set({ passwordHash, emailVerifiedAt: new Date() }).where(eq(members.id, memberId)));
    // Whoever knew the old password is signed out everywhere.
    await withDbRetry(() => db.delete(memberSessions).where(eq(memberSessions.memberId, memberId)));
    await startMemberSession(db, memberId);
    return OK;
  } catch (error) {
    console.error("[account] password reset failed:", error);
    return failed("That did not work. Try again in a moment.");
  }
}
