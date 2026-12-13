import { describe, expect, it } from "vitest";
import { parseFavorites, toggleFavoriteIn } from "./favorites";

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
