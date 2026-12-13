import { describe, expect, it } from "vitest";
import { buildSongIndex } from "./song-index";

const content = (rows: [string | undefined, string][]) => ({
  version: 1 as const,
  lines: rows.map(([chords, lyric]) => ({ chords, lyric })),
});

describe("buildSongIndex", () => {
  it("stores chords as if the song were in C", () => {
    const inD = buildSongIndex(content([["D   G   A7", "Numba sitha"], ["Bm", "sathutin"]]), "D Major");
    const inG = buildSongIndex(content([["G   C   D7", "Sanda eliye"], ["Em", "nahawee"]]), "G Major");
    expect(inD.chords).toEqual(["C", "F", "G7", "Am"]);
    expect(inG.chords).toEqual(inD.chords);
  });

  it("falls back to the first chord when no key is stated", () => {
    expect(buildSongIndex(content([["Em  D", "tharu athare"]]), null).chords).toEqual(["Cm", "A#"]);
  });

  it("spells flats as sharps so both spellings match", () => {
    expect(buildSongIndex(content([["C  Bb  Eb", "x"]]), "C Major").chords).toEqual(["C", "A#", "D#"]);
  });

  it("keeps only the words for lyric search", () => {
    const index = buildSongIndex(
      content([[undefined, "CHORUS"], ["C G", "Numba Sitha"], ["| G | - |", "—"], [undefined, "---"]]),
      null,
    );
    expect(index.searchText).toBe("chorus\nnumba sitha");
  });
});
