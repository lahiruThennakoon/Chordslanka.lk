import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies } from "next/headers";
import type { Db } from "@/db";
import { memberSessions, members } from "@/db/schema";
import { withDbRetry } from "@/server/db-retry";

/** The member cookie. Nothing under /admin reads it. */
const COOKIE = "cl_member";
/**
 * A plain marker beside the real cookie that page scripts can see. It grants
 * nothing: it only tells the page whether asking "who am I?" is worth a trip.
 */
const MARKER = "cl_m";
const SESSION_DAYS = 30;

export type CurrentMember = { id: string; name: string; email: string; emailVerified: boolean };

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Sign this browser in: store a hash of a fresh token and hand the token to the cookie. */
export async function startMemberSession(db: Db, memberId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await withDbRetry(() =>
    db
      .insert(memberSessions)
      .values({ tokenHash: hashToken(token), memberId, expiresAt })
      .onConflictDoNothing(),
  );
  // Old sessions of this member that have run out are of no use to anyone.
  await db
    .delete(memberSessions)
    .where(and(eq(memberSessions.memberId, memberId), lt(memberSessions.expiresAt, new Date())))
    .catch(() => undefined);
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
  jar.set(MARKER, "1", {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

/** Who this browser is signed in as, if anyone. */
export async function getCurrentMember(db: Db): Promise<CurrentMember | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token || token.length > 200) return null;
  const rows = await withDbRetry(() =>
    db
      .select({ id: members.id, name: members.name, email: members.email, verifiedAt: members.emailVerifiedAt })
      .from(memberSessions)
      .innerJoin(members, eq(members.id, memberSessions.memberId))
      .where(and(eq(memberSessions.tokenHash, hashToken(token)), gt(memberSessions.expiresAt, new Date())))
      .limit(1),
  );
  const row = rows[0];
  return row ? { id: row.id, name: row.name, email: row.email, emailVerified: row.verifiedAt !== null } : null;
}

/** Sign this browser out, here and on the server. */
export async function endMemberSession(db: Db): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  // The cookie goes first: whatever happens to the database, this browser is signed out.
  jar.delete(COOKIE);
  jar.delete(MARKER);
  if (token) {
    await withDbRetry(() => db.delete(memberSessions).where(eq(memberSessions.tokenHash, hashToken(token))));
  }
}
