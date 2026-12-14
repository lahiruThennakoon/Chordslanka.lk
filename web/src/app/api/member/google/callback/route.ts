import { randomBytes, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { memberSessions, members } from "@/db/schema";
import { clientIpFrom } from "@/lib/http/client-ip";
import { safeNextPath } from "@/lib/member-input";
import { hashPassword } from "@/lib/member-password";
import { countAttempt } from "@/lib/rate-limit/attempts";
import { withDbRetry } from "@/server/db-retry";
import {
  GOOGLE_STATE_COOKIE,
  fetchGoogleProfile,
  googleCallbackUrl,
  googleSignInEnabled,
  requestOrigin,
} from "@/server/google-signin";
import { startMemberSession } from "@/server/member-session";

const TRIES_PER_HOUR = 30;

/** A password nobody knows, for an account that signs in with Google. "Forgot your password?" sets a real one. */
const unusablePassword = () => hashPassword(randomBytes(32).toString("base64url"));

const sameText = (a: string, b: string) => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};

/** Google sends the visitor back here. Check the trip started in this browser, then sign them in. */
export async function GET(request: NextRequest) {
  const jar = await cookies();
  const saved = jar.get(GOOGLE_STATE_COOKIE)?.value ?? "";
  jar.delete({ name: GOOGLE_STATE_COOKIE, path: "/api/member/google" });
  const [savedState = "", savedNext = ""] = saved.split(".");
  const next = safeNextPath(Buffer.from(savedNext, "base64url").toString() || undefined);
  const origin = requestOrigin(request.headers, request.nextUrl.origin);
  const back = (problem: string) =>
    NextResponse.redirect(new URL(`/signin?problem=${problem}&next=${encodeURIComponent(next)}`, origin));

  const state = request.nextUrl.searchParams.get("state") ?? "";
  const code = request.nextUrl.searchParams.get("code") ?? "";
  if (!googleSignInEnabled() || !savedState || !sameText(savedState, state) || !code || code.length > 2000) {
    return back("google");
  }

  try {
    const db = getDb();
    const tries = await withDbRetry(() => countAttempt(db, `google-signin:${clientIpFrom(request.headers)}`));
    if (tries > TRIES_PER_HOUR) return back("busy");

    const profile = await fetchGoogleProfile(code, googleCallbackUrl(request.headers, request.nextUrl.origin));
    if (!profile) return back("google");

    const known = await withDbRetry(() =>
      db.select({ id: members.id }).from(members).where(eq(members.googleSub, profile.sub)).limit(1),
    );
    let memberId = known[0]?.id;

    if (!memberId) {
      const created = await withDbRetry(async () =>
        db
          .insert(members)
          .values({
            name: profile.name,
            email: profile.email,
            passwordHash: await unusablePassword(),
            googleSub: profile.sub,
            emailVerifiedAt: new Date(),
          })
          .onConflictDoNothing({ target: members.email })
          .returning({ id: members.id }),
      );
      memberId = created[0]?.id;
    }

    if (!memberId) {
      // The email already has a password account. Google has confirmed the
      // address is this person's. If nobody ever confirmed it for whoever set
      // the password, that password and any browser signed in with it go.
      const existing = await withDbRetry(() =>
        db
          .select({ id: members.id, verifiedAt: members.emailVerifiedAt })
          .from(members)
          .where(eq(members.email, profile.email))
          .limit(1),
      );
      const account = existing[0];
      if (!account) return back("google");
      const id = account.id;
      const confirmed = account.verifiedAt !== null;
      await withDbRetry(async () =>
        db
          .update(members)
          .set({
            googleSub: profile.sub,
            emailVerifiedAt: account.verifiedAt ?? new Date(),
            ...(confirmed ? {} : { passwordHash: await unusablePassword() }),
          })
          .where(eq(members.id, id)),
      );
      if (!confirmed) {
        await withDbRetry(() => db.delete(memberSessions).where(eq(memberSessions.memberId, id)));
      }
      memberId = id;
    }

    await startMemberSession(db, memberId);
    return NextResponse.redirect(new URL(next, origin));
  } catch (error) {
    console.error("[account] Google sign-in failed:", error);
    return back("google");
  }
}
