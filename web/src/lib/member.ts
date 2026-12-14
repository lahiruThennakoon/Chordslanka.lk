import { useSyncExternalStore } from "react";
import {
  deleteCategoryAction,
  loadAccountAction,
  moveFavoriteAction,
  saveCategoryAction,
  setFavoriteAction,
  signOutAction,
} from "@/app/(site)/account-actions";
import {
  currentCategories,
  currentFavorites,
  replaceFavorites,
  setFavoriteSink,
  type FavoriteChange,
} from "@/lib/favorites";

/** Whose favourites this browser is holding: a member's id, or nothing for a guest's own. */
const OWNER_KEY = "chordslanka:favorites-owner";

export type MemberState =
  | { status: "unknown" }
  | { status: "guest" }
  | { status: "member"; name: string; email: string; emailVerified: boolean };

const UNKNOWN: MemberState = { status: "unknown" };
let state: MemberState = UNKNOWN;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function set(next: MemberState): void {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function owner(): string | null {
  try {
    return window.localStorage.getItem(OWNER_KEY);
  } catch {
    return null;
  }
}

function setOwner(id: string | null): void {
  try {
    if (id) window.localStorage.setItem(OWNER_KEY, id);
    else window.localStorage.removeItem(OWNER_KEY);
  } catch {
    // Without storage there are no favourites to keep track of either.
  }
}

function send(change: FavoriteChange): Promise<unknown> {
  switch (change.type) {
    case "favorite":
      return setFavoriteAction(change.song.id, change.saved);
    case "move":
      return moveFavoriteAction(change.songId, change.categoryId);
    case "category-save":
      return saveCategoryAction(change.id, change.name);
    case "category-delete":
      return deleteCategoryAction(change.id);
  }
}

/**
 * Tell the account about a change, trying again if the connection drops.
 * Changes go one at a time and in order: a song cannot be filed under a
 * category the account has not heard of yet.
 */
let queue: Promise<void> = Promise.resolve();
function push(change: FavoriteChange): void {
  queue = queue.then(async () => {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        await send(change);
        return;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
      }
    }
  });
}

/** Whether this browser carries the marker that is set on sign-in. */
function mayBeSignedIn(): boolean {
  return /(?:^|;\s*)cl_m=1(?:;|$)/.test(document.cookie);
}

async function load(): Promise<void> {
  // Songs saved before signing in belong to the guest and join the account;
  // songs left over from an account stay with that account.
  const held = owner();
  // Most visitors are guests with nothing to fetch: they are not sent to the server at all.
  if (!held && !mayBeSignedIn()) {
    setFavoriteSink(null);
    set({ status: "guest" });
    return;
  }
  const guestSongs = held
    ? []
    : currentFavorites().map((song) => ({ id: song.id, categoryId: song.categoryId ?? null }));
  await queue;
  const account = await loadAccountAction(guestSongs, held ? [] : currentCategories());

  if (!account.member) {
    if (held) {
      replaceFavorites([]);
      setOwner(null);
    }
    setFavoriteSink(null);
    set({ status: "guest" });
    return;
  }

  replaceFavorites(account.favorites, account.categories);
  setOwner(account.member.id);
  setFavoriteSink(push);
  set({
    status: "member",
    name: account.member.name,
    email: account.member.email,
    emailVerified: account.member.emailVerified,
  });
}

/** Find out who is signed in and bring their favourites here. Safe to call often. */
export function loadMember(force = false): Promise<void> {
  if (loading && !force) return loading;
  loading = load().catch(() => {
    if (state.status === "unknown") set({ status: "guest" });
    loading = null;
  });
  return loading;
}

export async function signOutMember(): Promise<void> {
  await signOutAction();
  setFavoriteSink(null);
  replaceFavorites([]);
  setOwner(null);
  set({ status: "guest" });
}

/** Who is signed in. Unknown on the server and until the first check returns. */
export function useMember(): MemberState {
  return useSyncExternalStore(subscribe, () => state, () => UNKNOWN);
}
