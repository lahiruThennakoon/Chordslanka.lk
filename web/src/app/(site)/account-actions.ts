"use server";

import { and, asc, count, desc, eq, inArray } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/db";
import { memberCategories, memberFavorites, members, songs } from "@/db/schema";
import { cleanCategoryName, MAX_CATEGORIES, type Favorite, type FavoriteCategory } from "@/lib/favorite-rules";
import { parseSignIn, parseSignUp } from "@/lib/member-input";
import { DUMMY_PASSWORD_HASH, hashPassword, verifyPassword } from "@/lib/member-password";
import { clientIpFrom } from "@/lib/http/client-ip";
import { countAttempt } from "@/lib/rate-limit/attempts";
import { checkUploadRateLimit } from "@/lib/rate-limit/upload";
import { withDbRetry } from "@/server/db-retry";
import { sendVerificationLink } from "@/server/email-verification";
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

/** Sign-in tries allowed in an hour against one account, and from one address (which many people may share). */
const SIGN_IN_TRIES_PER_EMAIL = 10;
const SIGN_IN_TRIES_PER_ADDRESS = 30;
const MAX_FAVORITES = 500;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function clientAddress(): Promise<string> {
  return clientIpFrom(await headers());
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
    // The account works straight away; a mail that fails to go out can be asked for again.
    await sendVerificationLink(db, created[0].id, email).catch((error) => {
      console.error("[account] confirmation email failed:", error);
    });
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
    // Every try is counted before the password is looked at, so guesses sent
    // all at once are each counted and cannot outrun the limit.
    const address = await clientAddress();
    const [fromAddress, onAccount] = await Promise.all([
      withDbRetry(() => countAttempt(db, `signin-ip:${address}`)),
      withDbRetry(() => countAttempt(db, `signin-email:${email}`)),
    ]);
    if (fromAddress > SIGN_IN_TRIES_PER_ADDRESS || onAccount > SIGN_IN_TRIES_PER_EMAIL) {
      return failed("Too many tries. Wait an hour and try again.");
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

export type AccountState = {
  member: { id: string; name: string; email: string; emailVerified: boolean } | null;
  favorites: Favorite[];
  categories: FavoriteCategory[];
};

const SIGNED_OUT: AccountState = { member: null, favorites: [], categories: [] };
const isId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

/**
 * Who is signed in, with their favourites and categories. Songs saved and
 * categories made in this browser before signing in are passed along once
 * and join the account.
 */
export async function loadAccountAction(
  guestFavorites: { id: string; categoryId?: string | null }[],
  guestCategories: FavoriteCategory[],
): Promise<AccountState> {
  return withDbRetry(() => loadAccount(guestFavorites, guestCategories));
}

async function loadAccount(guestFavorites: unknown, guestCategories: unknown): Promise<AccountState> {
  const db = getDb();
  const member = await getCurrentMember(db);
  if (!member) return SIGNED_OUT;

  // Nothing the browser sends is trusted: ids are checked, names cleaned, counts capped.
  const wanted = new Map<string, string | null>();
  if (Array.isArray(guestFavorites)) {
    for (const entry of guestFavorites.slice(0, 200)) {
      if (typeof entry !== "object" || entry === null) continue;
      const { id, categoryId } = entry as Record<string, unknown>;
      if (isId(id)) wanted.set(id, isId(categoryId) ? categoryId : null);
    }
  }
  const incoming: FavoriteCategory[] = [];
  if (Array.isArray(guestCategories)) {
    for (const entry of guestCategories.slice(0, MAX_CATEGORIES)) {
      if (typeof entry !== "object" || entry === null) continue;
      const { id, name } = entry as Record<string, unknown>;
      const clean = typeof name === "string" ? cleanCategoryName(name) : null;
      if (isId(id) && clean) incoming.push({ id, name: clean });
    }
  }

  if (wanted.size === 0 && incoming.length === 0) {
    // The usual case: nothing to bring in, so both lists are fetched together.
    const [categories, favorites] = await Promise.all([
      listCategories(db, member.id),
      listFavorites(db, member.id),
    ]);
    return { member, favorites, categories };
  }

  let categories = await listCategories(db, member.id);
  const room = MAX_CATEGORIES - categories.length;
  if (incoming.length > 0 && room > 0) {
    // One timestamp apart each, so they keep the order they had in the browser.
    const now = Date.now();
    await db
      .insert(memberCategories)
      .values(
        incoming
          .slice(0, room)
          .map((category, index) => ({ ...category, memberId: member.id, createdAt: new Date(now + index) })),
      )
      .onConflictDoNothing();
    categories = await listCategories(db, member.id);
  }
  const mine = new Set(categories.map((category) => category.id));

  if (wanted.size > 0) {
    // Only songs that exist and are published can be saved.
    const real = await db
      .select({ id: songs.id })
      .from(songs)
      .where(and(inArray(songs.id, [...wanted.keys()]), eq(songs.status, "published")));
    if (real.length > 0) {
      await db
        .insert(memberFavorites)
        .values(
          real.map((song) => {
            const categoryId = wanted.get(song.id) ?? null;
            return {
              memberId: member.id,
              songId: song.id,
              categoryId: categoryId && mine.has(categoryId) ? categoryId : null,
            };
          }),
        )
        .onConflictDoNothing();
    }
  }

  const favorites = await listFavorites(db, member.id);
  return { member, favorites, categories };
}

async function listFavorites(db: ReturnType<typeof getDb>, memberId: string): Promise<Favorite[]> {
  const rows = await db
    .select({
      id: songs.id,
      title: songs.title,
      artist: songs.artistDisplayName,
      categoryId: memberFavorites.categoryId,
    })
    .from(memberFavorites)
    .innerJoin(songs, and(eq(songs.id, memberFavorites.songId), eq(songs.status, "published")))
    .where(eq(memberFavorites.memberId, memberId))
    .orderBy(desc(memberFavorites.createdAt))
    .limit(MAX_FAVORITES);
  return rows.map(({ categoryId, ...song }) => (categoryId ? { ...song, categoryId } : song));
}

function listCategories(db: ReturnType<typeof getDb>, memberId: string): Promise<FavoriteCategory[]> {
  return db
    .select({ id: memberCategories.id, name: memberCategories.name })
    .from(memberCategories)
    .where(eq(memberCategories.memberId, memberId))
    .orderBy(asc(memberCategories.createdAt), asc(memberCategories.id))
    .limit(MAX_CATEGORIES);
}

/** Save or unsave one song on the signed-in member's account. */
export async function setFavoriteAction(songId: string, saved: boolean): Promise<{ ok: boolean }> {
  if (!isId(songId)) return { ok: false };
  return withDbRetry(() => setFavorite(songId, saved === true));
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
  const [real, held] = await Promise.all([
    db
      .select({ id: songs.id })
      .from(songs)
      .where(and(eq(songs.id, songId), eq(songs.status, "published")))
      .limit(1),
    db.select({ total: count() }).from(memberFavorites).where(eq(memberFavorites.memberId, member.id)),
  ]);
  if (!real[0] || (held[0]?.total ?? 0) >= MAX_FAVORITES) return { ok: false };
  await db.insert(memberFavorites).values({ memberId: member.id, songId }).onConflictDoNothing();
  return { ok: true };
}

/** Make a category, or rename one the member already has. */
export async function saveCategoryAction(id: string, name: string): Promise<{ ok: boolean }> {
  const clean = typeof name === "string" ? cleanCategoryName(name) : null;
  if (!isId(id) || !clean) return { ok: false };
  return withDbRetry(async () => {
    const db = getDb();
    const member = await getCurrentMember(db);
    if (!member) return { ok: false };

    // The id comes from the browser, so a rename only ever touches the member's own row.
    const renamed = await db
      .update(memberCategories)
      .set({ name: clean })
      .where(and(eq(memberCategories.id, id), eq(memberCategories.memberId, member.id)))
      .returning({ id: memberCategories.id });
    if (renamed[0]) return { ok: true };

    const held = await db
      .select({ total: count() })
      .from(memberCategories)
      .where(eq(memberCategories.memberId, member.id));
    if ((held[0]?.total ?? 0) >= MAX_CATEGORIES) return { ok: false };
    const made = await db
      .insert(memberCategories)
      .values({ id, memberId: member.id, name: clean })
      .onConflictDoNothing()
      .returning({ id: memberCategories.id });
    return { ok: !!made[0] };
  });
}

/** Remove a category. Its songs stay saved, filed under nothing. */
export async function deleteCategoryAction(id: string): Promise<{ ok: boolean }> {
  if (!isId(id)) return { ok: false };
  return withDbRetry(async () => {
    const db = getDb();
    const member = await getCurrentMember(db);
    if (!member) return { ok: false };
    await db
      .delete(memberCategories)
      .where(and(eq(memberCategories.id, id), eq(memberCategories.memberId, member.id)));
    return { ok: true };
  });
}

/** File a saved song under one of the member's categories, or under none. */
export async function moveFavoriteAction(songId: string, categoryId: string | null): Promise<{ ok: boolean }> {
  if (!isId(songId) || (categoryId !== null && !isId(categoryId))) return { ok: false };
  return withDbRetry(async () => {
    const db = getDb();
    const member = await getCurrentMember(db);
    if (!member) return { ok: false };
    if (categoryId) {
      const own = await db
        .select({ id: memberCategories.id })
        .from(memberCategories)
        .where(and(eq(memberCategories.id, categoryId), eq(memberCategories.memberId, member.id)))
        .limit(1);
      if (!own[0]) return { ok: false };
    }
    await db
      .update(memberFavorites)
      .set({ categoryId })
      .where(and(eq(memberFavorites.memberId, member.id), eq(memberFavorites.songId, songId)));
    return { ok: true };
  });
}
