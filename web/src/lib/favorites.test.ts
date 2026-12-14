import { describe, expect, it } from "vitest";
import {
  cleanCategoryName,
  favoritesInList,
  groupFavorites,
  parseCategories,
  parseFavorites,
  toggleFavoriteIn,
} from "./favorites";

const a = { id: "a", title: "Song A", artist: "Artist" };
const b = { id: "b", title: "Song B", artist: null };

describe("parseFavorites", () => {
  it("reads a stored list", () => {
    expect(parseFavorites(JSON.stringify([a, b]))).toEqual([a, b]);
  });

  it("treats missing or broken text as empty", () => {
    expect(parseFavorites(null)).toEqual([]);
    expect(parseFavorites("{not json")).toEqual([]);
    expect(parseFavorites('{"id":"a"}')).toEqual([]);
  });

  it("drops entries without an id and title", () => {
    expect(parseFavorites(JSON.stringify([a, { id: 3 }, "x", null]))).toEqual([a]);
  });
});

describe("toggleFavoriteIn", () => {
  it("adds a new song at the front", () => {
    expect(toggleFavoriteIn([a], b)).toEqual([b, a]);
  });

  it("removes a song that is already saved", () => {
    expect(toggleFavoriteIn([b, a], a)).toEqual([b]);
  });
});

describe("categories", () => {
  const rock = { id: "c1", name: "Rock" };
  const slow = { id: "c2", name: "Slow songs" };

  it("tidies a category name and refuses an empty one", () => {
    expect(cleanCategoryName("  Sunday   service ")).toBe("Sunday service");
    expect(cleanCategoryName("   ")).toBeNull();
    expect(cleanCategoryName("x".repeat(60))).toHaveLength(40);
  });

  it("reads stored categories, dropping broken and repeated entries", () => {
    expect(parseCategories(JSON.stringify([rock, { id: "c1", name: "Again" }, { id: 4 }, { id: "c3", name: " " }, slow]))).toEqual([rock, slow]);
    expect(parseCategories("nope")).toEqual([]);
  });

  it("keeps a song's category when stored and read back", () => {
    const filed = { ...a, categoryId: "c1" };
    expect(parseFavorites(JSON.stringify([filed, b]))).toEqual([filed, b]);
  });

  it("groups songs by category, with unfiled and orphaned songs last", () => {
    const songs = [{ ...a, categoryId: "c2" }, b, { id: "c", title: "Song C", artist: null, categoryId: "gone" }];
    const groups = groupFavorites(songs, [rock, slow]);
    expect(groups.map((group) => [group.category?.name ?? null, group.songs.map((song) => song.id)])).toEqual([
      ["Rock", []],
      ["Slow songs", ["a"]],
      [null, ["b", "c"]],
    ]);
  });

  it("gives the songs of one list by its link value", () => {
    const songs = [{ ...a, categoryId: "c1" }, b];
    expect(favoritesInList(songs, [rock], "c1")).toEqual({ name: "Rock", songs: [songs[0]] });
    expect(favoritesInList(songs, [rock], "none")).toEqual({ name: "Not in a category", songs: [b] });
    expect(favoritesInList(songs, [rock], "all")?.songs).toHaveLength(2);
    expect(favoritesInList(songs, [rock], "unknown")).toBeNull();
  });
});
