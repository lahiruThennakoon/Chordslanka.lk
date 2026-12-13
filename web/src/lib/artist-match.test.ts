import { describe, expect, it } from "vitest";
import { matchArtists } from "./artist-match";

const artists = [
  { id: "1", name: "Milton Perera", songs: 15 },
  { id: "2", name: "Milton  Mallawarachchi", songs: 74 },
  { id: "3", name: "Nanda Malani", songs: 41 },
  { id: "4", name: "Hamilton Silva", songs: 90 },
  { id: "5", name: "Jo Perera", songs: 3 },
  { id: "6", name: "Amal Kumara", songs: 99 },
];

const names = (query: string, limit?: number) =>
  matchArtists(artists, query, limit).map((artist) => artist.name);

describe("matchArtists", () => {
  it("returns nothing for an empty query", () => {
    expect(names("")).toEqual([]);
    expect(names("   ")).toEqual([]);
  });

  it("puts names that start with the query first, larger catalogues leading", () => {
    expect(names("milton")).toEqual(["Milton  Mallawarachchi", "Milton Perera", "Hamilton Silva"]);
  });

  it("ranks a later word that starts with the query above a mid-word match", () => {
    expect(names("mal")).toEqual(["Milton  Mallawarachchi", "Nanda Malani", "Amal Kumara"]);
  });

  it("matches every word in any order and ignores case and extra spaces", () => {
    expect(names("PERERA  mil")).toEqual(["Milton Perera"]);
    expect(names("milton mallawarachchi")).toEqual(["Milton  Mallawarachchi"]);
  });

  it("honours the limit", () => {
    expect(names("a", 2)).toHaveLength(2);
  });

  it("returns nothing when no name matches", () => {
    expect(names("zzz")).toEqual([]);
  });
});
