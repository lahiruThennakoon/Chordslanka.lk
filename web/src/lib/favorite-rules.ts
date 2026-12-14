/** The rules of favourites and their categories, usable in the browser and on the server alike. */

/** A saved song, with enough to list it without asking the server. */
export type Favorite = {
  id: string;
  title: string;
  artist: string | null;
  /** The category it is filed under, if any. */
  categoryId?: string | null;
};

/** A named group of favourites: a setlist, a mood, a practice pile. */
export type FavoriteCategory = { id: string; name: string };

export const MAX_CATEGORY_NAME = 40;
export const MAX_CATEGORIES = 50;

/** A change to the favourites, passed on so a signed-in member's account can follow. */
export type FavoriteChange =
  | { type: "favorite"; song: Favorite; saved: boolean }
  | { type: "move"; songId: string; categoryId: string | null }
  | { type: "category-save"; id: string; name: string }
  | { type: "category-delete"; id: string };

const EMPTY: Favorite[] = [];
const NO_CATEGORIES: FavoriteCategory[] = [];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Parse stored text; anything unreadable counts as no favourites. */
export function parseFavorites(raw: string | null): Favorite[] {
  if (!raw) return EMPTY;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY;
    return parsed
      .filter(
        (entry): entry is Record<string, unknown> =>
          isRecord(entry) && typeof entry.id === "string" && typeof entry.title === "string",
      )
      .map((entry) => ({
        id: entry.id as string,
        title: entry.title as string,
        artist: typeof entry.artist === "string" ? entry.artist : null,
        ...(typeof entry.categoryId === "string" ? { categoryId: entry.categoryId } : {}),
      }));
  } catch {
    return EMPTY;
  }
}

/** A category name as it is kept: single-spaced, trimmed, not too long. Null when empty. */
export function cleanCategoryName(raw: string): string | null {
  const name = raw.replace(/\s+/g, " ").trim().slice(0, MAX_CATEGORY_NAME).trim();
  return name || null;
}

export function parseCategories(raw: string | null): FavoriteCategory[] {
  if (!raw) return NO_CATEGORIES;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return NO_CATEGORIES;
    const seen = new Set<string>();
    const list: FavoriteCategory[] = [];
    for (const entry of parsed) {
      if (!isRecord(entry) || typeof entry.id !== "string" || typeof entry.name !== "string") continue;
      const name = cleanCategoryName(entry.name);
      if (!name || seen.has(entry.id)) continue;
      seen.add(entry.id);
      list.push({ id: entry.id, name });
    }
    return list.slice(0, MAX_CATEGORIES);
  } catch {
    return NO_CATEGORIES;
  }
}

/** Add the song, or remove it if it is already saved. Newest first. */
export function toggleFavoriteIn(list: Favorite[], song: Favorite): Favorite[] {
  return list.some((entry) => entry.id === song.id)
    ? list.filter((entry) => entry.id !== song.id)
    : [song, ...list];
}

export function withCategory(song: Favorite, categoryId: string | null): Favorite {
  const next: Favorite = { id: song.id, title: song.title, artist: song.artist };
  if (categoryId) next.categoryId = categoryId;
  return next;
}

export type FavoriteGroup = { category: FavoriteCategory | null; songs: Favorite[] };

/**
 * Favourites by category, in category order, then the ones filed nowhere.
 * A song pointing at a category that no longer exists counts as unfiled.
 */
export function groupFavorites(favorites: Favorite[], categories: FavoriteCategory[]): FavoriteGroup[] {
  const known = new Set(categories.map((category) => category.id));
  const groups: FavoriteGroup[] = categories.map((category) => ({
    category,
    songs: favorites.filter((song) => song.categoryId === category.id),
  }));
  groups.push({
    category: null,
    songs: favorites.filter((song) => !song.categoryId || !known.has(song.categoryId)),
  });
  return groups;
}

/** The values a link carries to say which list a song was opened from. */
export const ALL_FAVORITES = "all";
export const UNFILED = "none";

/** The songs of one list, in the order they are shown: a category, the unfiled ones, or everything. */
export function favoritesInList(
  favorites: Favorite[],
  categories: FavoriteCategory[],
  list: string,
): { name: string; songs: Favorite[] } | null {
  if (list === ALL_FAVORITES) return { name: "All favourites", songs: favorites };
  const groups = groupFavorites(favorites, categories);
  const group =
    list === UNFILED ? groups[groups.length - 1] : groups.find((entry) => entry.category?.id === list);
  if (!group) return null;
  return { name: group.category?.name ?? "Not in a category", songs: group.songs };
}
