import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import type { Db } from "@/db";
import { memberEmailVerifications, members } from "@/db/schema";
import { siteUrl } from "@/lib/site-url";
import { withDbRetry } from "@/server/db-retry";
import { sendVerificationEmail } from "@/server/member-mail";

const LINK_HOURS = 24;
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Email a member the link that confirms their address. Asking again cancels the earlier link. */
export async function sendVerificationLink(db: Db, memberId: string, email: string): Promise<boolean> {
  const token = randomBytes(32).toString("base64url");
  await withDbRetry(() => db.delete(memberEmailVerifications).where(eq(memberEmailVerifications.memberId, memberId)));
  await withDbRetry(() =>
    db.insert(memberEmailVerifications).values({
      tokenHash: hashToken(token),
      memberId,
      expiresAt: new Date(Date.now() + LINK_HOURS * 60 * 60 * 1000),
    }),
  );
  return sendVerificationEmail(email, `${siteUrl}/api/member/verify?token=${token}`);
}

/** Use a link from the email. True when it was good; it works once. */
export async function confirmEmail(db: Db, token: string): Promise<boolean> {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return false;
  const used = await withDbRetry(() =>
    db
      .delete(memberEmailVerifications)
      .where(
        and(eq(memberEmailVerifications.tokenHash, hashToken(token)), gt(memberEmailVerifications.expiresAt, new Date())),
      )
      .returning({ memberId: memberEmailVerifications.memberId }),
  );
  const memberId = used[0]?.memberId;
  if (!memberId) return false;
  await withDbRetry(() => db.update(members).set({ emailVerifiedAt: new Date() }).where(eq(members.id, memberId)));
  return true;
}
