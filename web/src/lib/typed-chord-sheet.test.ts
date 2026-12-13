import { describe, expect, it } from "vitest";
import { parseTypedChordSheet } from "./typed-chord-sheet";

describe("parseTypedChordSheet", () => {
  it("pairs each chord row with the lyric under it and keeps its indent", () => {
    const { lines } = parseTypedChordSheet(
      [
        "CHORUS",
        "        C         G      E",
        "වළා තීරයෙන් එහා කොහේද ලෝකයක්",
        "",
        "INTER",
        "| G | - | Am | - |",
        "---",
      ].join("\n"),
    );
    expect(lines).toEqual([
      { lyric: "CHORUS" },
      { chords: "        C         G      E", lyric: "වළා තීරයෙන් එහා කොහේද ලෝකයක්" },
      { lyric: "INTER" },
      { chords: "| G | - | Am | - |", lyric: "—" },
      { lyric: "---" },
    ]);
  });

  it("accepts lyrics typed in Latin letters", () => {
    const { lines } = parseTypedChordSheet("F         Eb      F\nMata mathakai mana bendu");
    expect(lines).toEqual([
      { chords: "F         Eb      F", lyric: "Mata mathakai mana bendu" },
    ]);
  });

  it("turns tabs into spaces so chords stay in their columns", () => {
    const { lines } = parseTypedChordSheet("\tC\nසොයා ඇඳෙන් පැතුම්");
    expect(lines[0]?.chords).toBe("    C");
  });
});
