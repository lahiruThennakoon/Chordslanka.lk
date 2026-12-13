import { describe, expect, it } from "vitest";
import { isChordName, isChordRow, listChords } from "./chord-token";

describe("isChordName", () => {
  it.each(["Am", "C", "F#m7", "Ebdim", "Dsus4", "A7", "Cmaj7", "G/B", "Bb", "Cadd9", "E7#9"])(
    "accepts %s",
    (chord) => expect(isChordName(chord)).toBe(true),
  );
  it.each(["Eya", "Guru", "Enamudhu", "Durapena", "daane", "Add", "Bad", "Mama"])(
    "rejects %s",
    (word) => expect(isChordName(word)).toBe(false),
  );
});

describe("isChordRow", () => {
  it("accepts chord rows and progressions", () => {
    expect(isChordRow("C        G     D")).toBe(true);
    expect(isChordRow("G / Em / G / Em")).toBe(true);
    expect(isChordRow("END:- Eb/F/G/")).toBe(false);
    expect(isChordRow("Eb/F/G/")).toBe(true);
    expect(isChordRow("Am - C - x2")).toBe(true);
  });

  it("accepts chords grouped in brackets", () => {
    expect(isChordRow("G       Bm          G     (G/Ab/Am)")).toBe(true);
    expect(isChordRow("[C,G]  Am")).toBe(true);
    expect(isChordRow("(oya nalale)")).toBe(false);
    expect(listChords(["G  (G/Ab/Am)"])).toEqual(["G", "Ab", "Am"]);
  });

  it("rejects lyrics typed in Latin letters", () => {
    expect(isChordRow("Eya mata hodin daane")).toBe(false);
    expect(isChordRow("Guru paata handawe")).toBe(false);
    expect(isChordRow("Enamudhu api ekamai")).toBe(false);
    expect(isChordRow("A")).toBe(true);
  });
});

describe("listChords", () => {
  it("lists each chord once and skips words", () => {
    expect(listChords(["C  G  D", "Eya mata", "|Am | - | C |", "G/B"])).toEqual([
      "C", "G", "D", "Am", "B",
    ]);
  });
});
