import { useSyncExternalStore } from "react";

/** A saved song, with enough to list it without asking the server. */
export type Favorite = { id: string; title: string; artist: string | null };

const STORAGE_KEY = "chordslanka:favorites";
const EMPTY: Favorite[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedList: Favorite[] = EMPTY;

function isFavorite(value: unknown): value is Favorite {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Record<string, unknown>;
  return typeof entry.id === "string" && typeof entry.title === "string";
}

/** Parse stored text; anything unreadable counts as no favourites. */
export function parseFavorites(raw: string | null): Favorite[] {
  if (!raw) return EMPTY;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY;
    return parsed.filter(isFavorite).map((entry) => ({
      id: entry.id,
      title: entry.title,
      artist: typeof entry.artist === "string" ? entry.artist : null,
    }));
  } catch {
    return EMPTY;
  }
}

/** Add the song, or remove it if it is already saved. Newest first. */
export function toggleFavoriteIn(list: Favorite[], song: Favorite): Favorite[] {
  return list.some((entry) => entry.id === song.id)
    ? list.filter((entry) => entry.id !== song.id)
    : [song, ...list];
}

function getSnapshot(): Favorite[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage can be blocked; the list is then simply empty.
  }
  // The same text must give the same array, or React re-renders forever.
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedList = parseFavorites(raw);
  }
  return cachedList;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function write(next: Favorite[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    return false;
  }
  listeners.forEach((listener) => listener());
  return true;
}

/** Told of every save and unsave, so a signed-in member's account can follow. */
let sink: ((song: Favorite, saved: boolean) => void) | null = null;

export function setFavoriteSink(next: typeof sink): void {
  sink = next;
}

export function toggleFavorite(song: Favorite): void {
  const next = toggleFavoriteIn(getSnapshot(), song);
  if (!write(next)) return;
  sink?.(song, next.some((entry) => entry.id === song.id));
}

/** Put this list in place of what the browser holds, as when an account's favourites arrive. */
export function replaceFavorites(list: Favorite[]): void {
  write(list);
}

/** What the browser holds right now, outside React. */
export function currentFavorites(): Favorite[] {
  return getSnapshot();
}

/** The visitor's saved songs. Empty on the server and until the page is live. */
export function useFavorites(): Favorite[] {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}
