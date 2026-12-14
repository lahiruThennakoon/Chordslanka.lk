"use server";

import { and, desc, eq, inArray } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/db";
import { memberFavorites, members, songs } from "@/db/schema";
import type { Favorite } from "@/lib/favorites";
import { parseSignIn, parseSignUp } from "@/lib/member-input";
import { DUMMY_PASSWORD_HASH, hashPassword, verifyPassword } from "@/lib/member-password";
import { recordFailedAttempt, tooManyAttempts } from "@/lib/rate-limit/attempts";
import { checkUploadRateLimit } from "@/lib/rate-limit/upload";
import { withDbRetry } from "@/server/db-retry";
import { endMemberSession, getCurrentMember, startMemberSession } from "@/server/member-session";

export type AccountFormState =
  | { status: "idle" }
  | { status: "ok" }
  /** What was typed comes back, password aside, so the form need not be filled in again. */
  | { status: "error"; message: string; name?: string; email?: string };

const OK: AccountFormState = { status: "ok" };
const kept = (form: FormData) => ({
  name: String(form.get("name") ?? "").slice(0, 60),
  email: String(form.get("email") ?? "").slice(0, 254),
});
const failedWith = (form: FormData) => (message: string): AccountFormState => ({
  status: "error",
  message,
  ...kept(form),
});
const TRY_LATER = "That did not work. Try again in a moment.";

/** Wrong guesses allowed in an hour, from one address or against one account. */
const SIGN_IN_FAILURES_PER_HOUR = 10;
const MAX_FAVORITES = 500;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function clientAddress(): Promise<string> {
  const list = await headers();
  return list.get("x-forwarded-for")?.split(",")[0]?.trim() || list.get("x-real-ip")?.trim() || "unknown";
}

export async function signUpAction(_previous: AccountFormState, form: FormData): Promise<AccountFormState> {
  // Bots fill every field; people never see this one.
  if (String(form.get("website") ?? "") !== "") return OK;
  const failed = failedWith(form);
  const parsed = parseSignUp(Object.fromEntries(form));
  if (!parsed.ok) return failed(parsed.message);

  try {
    const db = getDb();
    const limit = await checkUploadRateLimit(db, `signup:${await clientAddress()}`);
    if (!limit.ok) return failed("Too many new accounts from here. Try again in an hour.");

    const { name, email, password } = parsed.value;
    const created = await db
      .insert(members)
      .values({ name, email, passwordHash: await hashPassword(password) })
      .onConflictDoNothing({ target: members.email })
      .returning({ id: members.id });
    if (!created[0]) return failed("That email already has an account. Sign in instead.");

    await startMemberSession(db, created[0].id);
    return OK;
  } catch (error) {
    console.error("[account] sign-up failed:", error);
    return failed(TRY_LATER);
  }
}

export async function signInAction(_previous: AccountFormState, form: FormData): Promise<AccountFormState> {
  const failed = failedWith(form);
  const parsed = parseSignIn(Object.fromEntries(form));
  if (!parsed.ok) return failed(parsed.message);
  const { email, password } = parsed.value;

  try {
    const db = getDb();
    const keys = [`signin-ip:${await clientAddress()}`, `signin-email:${email}`];
    for (const key of keys) {
      if (await withDbRetry(() => tooManyAttempts(db, key, SIGN_IN_FAILURES_PER_HOUR))) {
        return failed("Too many wrong tries. Wait an hour and try again.");
      }
    }

    const rows = await withDbRetry(() =>
      db
        .select({ id: members.id, passwordHash: members.passwordHash })
        .from(members)
        .where(eq(members.email, email))
        .limit(1),
    );
    // An unknown email is checked against a dummy hash, so it takes as long
    // as a wrong password and the answer gives nothing away.
    const matches = await verifyPassword(password, rows[0]?.passwordHash ?? DUMMY_PASSWORD_HASH);
    if (!rows[0] || !matches) {
      for (const key of keys) await withDbRetry(() => recordFailedAttempt(db, key));
      return failed("That email and password do not match an account.");
    }

    await startMemberSession(db, rows[0].id);
    return OK;
  } catch (error) {
    console.error("[account] sign-in failed:", error);
    return failed(TRY_LATER);
  }
}

export async function signOutAction(): Promise<void> {
  try {
    await endMemberSession(getDb());
  } catch (error) {
    console.error("[account] sign-out failed:", error);
  }
}

export type AccountState = { member: { id: string; name: string } | null; favorites: Favorite[] };

/**
 * Who is signed in, and their favourites. Songs saved in this browser before
 * signing in are passed along once and join the account.
 */
export async function loadAccountAction(guestFavoriteIds: string[]): Promise<AccountState> {
  return withDbRetry(() => loadAccount(guestFavoriteIds));
}

async function loadAccount(guestFavoriteIds: string[]): Promise<AccountState> {
  const db = getDb();
  const member = await getCurrentMember(db);
  if (!member) return { member: null, favorites: [] };

  const ids = Array.isArray(guestFavoriteIds)
    ? [...new Set(guestFavoriteIds.filter((id) => typeof id === "string" && UUID.test(id)))].slice(0, 200)
    : [];
  if (ids.length > 0) {
    // Only songs that exist and are published can be saved.
    const real = await db
      .select({ id: songs.id })
      .from(songs)
      .where(and(inArray(songs.id, ids), eq(songs.status, "published")));
    if (real.length > 0) {
      await db
        .insert(memberFavorites)
        .values(real.map((song) => ({ memberId: member.id, songId: song.id })))
        .onConflictDoNothing();
    }
  }

  const favorites = await db
    .select({ id: songs.id, title: songs.title, artist: songs.artistDisplayName })
    .from(memberFavorites)
    .innerJoin(songs, and(eq(songs.id, memberFavorites.songId), eq(songs.status, "published")))
    .where(eq(memberFavorites.memberId, member.id))
    .orderBy(desc(memberFavorites.createdAt))
    .limit(MAX_FAVORITES);
  return { member: { id: member.id, name: member.name }, favorites };
}

/** Save or unsave one song on the signed-in member's account. */
export async function setFavoriteAction(songId: string, saved: boolean): Promise<{ ok: boolean }> {
  if (typeof songId !== "string" || !UUID.test(songId)) return { ok: false };
  return withDbRetry(() => setFavorite(songId, saved));
}

async function setFavorite(songId: string, saved: boolean): Promise<{ ok: boolean }> {
  const db = getDb();
  const member = await getCurrentMember(db);
  if (!member) return { ok: false };

  if (!saved) {
    await db
      .delete(memberFavorites)
      .where(and(eq(memberFavorites.memberId, member.id), eq(memberFavorites.songId, songId)));
    return { ok: true };
  }
  const real = await db
    .select({ id: songs.id })
    .from(songs)
    .where(and(eq(songs.id, songId), eq(songs.status, "published")))
    .limit(1);
  if (!real[0]) return { ok: false };
  await db.insert(memberFavorites).values({ memberId: member.id, songId }).onConflictDoNothing();
  return { ok: true };
}
