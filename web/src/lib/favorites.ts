import { useSyncExternalStore } from "react";
import {
  cleanCategoryName,
  MAX_CATEGORIES,
  parseCategories,
  parseFavorites,
  toggleFavoriteIn,
  withCategory,
  type Favorite,
  type FavoriteCategory,
  type FavoriteChange,
} from "@/lib/favorite-rules";

export * from "@/lib/favorite-rules";

/** The browser's copy of the favourites and their categories. */

const STORAGE_KEY = "chordslanka:favorites";
const CATEGORIES_KEY = "chordslanka:favorite-categories";
const EMPTY: Favorite[] = [];
const NO_CATEGORIES: FavoriteCategory[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedList: Favorite[] = EMPTY;
let cachedCategoriesRaw: string | null = null;
let cachedCategories: FavoriteCategory[] = NO_CATEGORIES;

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    // Storage can be blocked; the list is then simply empty.
    return null;
  }
}

function getSnapshot(): Favorite[] {
  const raw = read(STORAGE_KEY);
  // The same text must give the same array, or React re-renders forever.
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedList = parseFavorites(raw);
  }
  return cachedList;
}

function getCategoriesSnapshot(): FavoriteCategory[] {
  const raw = read(CATEGORIES_KEY);
  if (raw !== cachedCategoriesRaw) {
    cachedCategoriesRaw = raw;
    cachedCategories = parseCategories(raw);
  }
  return cachedCategories;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function write(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return false;
  }
  listeners.forEach((listener) => listener());
  return true;
}

let sink: ((change: FavoriteChange) => void) | null = null;

export function setFavoriteSink(next: typeof sink): void {
  sink = next;
}

export function toggleFavorite(song: Favorite): void {
  const next = toggleFavoriteIn(getSnapshot(), song);
  if (!write(STORAGE_KEY, next)) return;
  sink?.({ type: "favorite", song, saved: next.some((entry) => entry.id === song.id) });
}

/** File a saved song under a category, or under none. */
export function moveFavorite(songId: string, categoryId: string | null): void {
  const list = getSnapshot();
  if (!list.some((song) => song.id === songId)) return;
  const next = list.map((song) => (song.id === songId ? withCategory(song, categoryId) : song));
  if (write(STORAGE_KEY, next)) sink?.({ type: "move", songId, categoryId });
}

/** Make a category and return its id, or null if the name is empty or there are too many. */
export function createCategory(rawName: string): string | null {
  const name = cleanCategoryName(rawName);
  const list = getCategoriesSnapshot();
  if (!name || list.length >= MAX_CATEGORIES) return null;
  const id = crypto.randomUUID();
  if (!write(CATEGORIES_KEY, [...list, { id, name }])) return null;
  sink?.({ type: "category-save", id, name });
  return id;
}

export function renameCategory(id: string, rawName: string): boolean {
  const name = cleanCategoryName(rawName);
  const list = getCategoriesSnapshot();
  if (!name || !list.some((category) => category.id === id)) return false;
  const next = list.map((category) => (category.id === id ? { id, name } : category));
  if (!write(CATEGORIES_KEY, next)) return false;
  sink?.({ type: "category-save", id, name });
  return true;
}

/** Remove a category. Its songs stay saved, filed under nothing. */
export function deleteCategory(id: string): void {
  const list = getCategoriesSnapshot();
  if (!list.some((category) => category.id === id)) return;
  write(
    STORAGE_KEY,
    getSnapshot().map((song) => (song.categoryId === id ? withCategory(song, null) : song)),
  );
  if (write(CATEGORIES_KEY, list.filter((category) => category.id !== id))) {
    sink?.({ type: "category-delete", id });
  }
}

/** Put these in place of what the browser holds, as when an account's favourites arrive. */
export function replaceFavorites(list: Favorite[], categories: FavoriteCategory[] = []): void {
  write(CATEGORIES_KEY, categories);
  write(STORAGE_KEY, list);
}

/** What the browser holds right now, outside React. */
export function currentFavorites(): Favorite[] {
  return getSnapshot();
}

export function currentCategories(): FavoriteCategory[] {
  return getCategoriesSnapshot();
}

/** The visitor's saved songs. Empty on the server and until the page is live. */
export function useFavorites(): Favorite[] {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}

export function useFavoriteCategories(): FavoriteCategory[] {
  return useSyncExternalStore(subscribe, getCategoriesSnapshot, () => NO_CATEGORIES);
}
