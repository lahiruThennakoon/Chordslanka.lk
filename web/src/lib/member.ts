import { useSyncExternalStore } from "react";
import {
  loadAccountAction,
  setFavoriteAction,
  signOutAction,
} from "@/app/(site)/account-actions";
import { currentFavorites, replaceFavorites, setFavoriteSink } from "@/lib/favorites";

/** Whose favourites this browser is holding: a member's id, or nothing for a guest's own. */
const OWNER_KEY = "chordslanka:favorites-owner";

export type MemberState =
  | { status: "unknown" }
  | { status: "guest" }
  | { status: "member"; name: string };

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

/** Tell the account about a save or unsave, trying again if the connection drops. */
async function pushFavorite(songId: string, saved: boolean): Promise<void> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await setFavoriteAction(songId, saved);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
    }
  }
}

async function load(): Promise<void> {
  // Songs saved before signing in belong to the guest and join the account;
  // songs left over from an account stay with that account.
  const held = owner();
  const guestIds = held ? [] : currentFavorites().map((song) => song.id);
  const account = await loadAccountAction(guestIds);

  if (!account.member) {
    if (held) {
      replaceFavorites([]);
      setOwner(null);
    }
    setFavoriteSink(null);
    set({ status: "guest" });
    return;
  }

  replaceFavorites(account.favorites);
  setOwner(account.member.id);
  setFavoriteSink((song, saved) => void pushFavorite(song.id, saved));
  set({ status: "member", name: account.member.name });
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
