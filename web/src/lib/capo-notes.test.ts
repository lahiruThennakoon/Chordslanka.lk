import { describe, expect, it } from "vitest";
import { stripCapoNotes } from "./capo-notes";

const lyric = (text: string) => ({ lyric: text });
const sung = (chords: string, text: string) => ({ chords, lyric: text });

describe("stripCapoNotes", () => {
  it("removes capo notes above the first line", () => {
    const lines = [
      lyric("Capo on first Eminor"),
      lyric("No Capo Fminor"),
      sung("Em D C", "Andurui mage dan hithama thama"),
    ];
    expect(stripCapoNotes(lines)).toEqual([lines[2]]);
  });

  it("removes the divider left at the top", () => {
    const lines = [lyric("Capo on 3rd Eminor"), lyric("No Capo Gminor"), lyric("---"), lyric("Intro"), sung("Em | Bm", "—")];
    expect(stripCapoNotes(lines)).toEqual([lines[3], lines[4]]);
  });

  it("removes a note split over several lines", () => {
    const lines = [
      lyric("Paata As ft. someone"),
      lyric("to play with capo"),
      lyric("Capo on 1st transpose to"),
      lyric("Eminor"),
      lyric("---"),
      lyric("Intro"),
      sung("Fm Eb", "—"),
    ];
    expect(stripCapoNotes(lines).map((line) => line.lyric)).toEqual(["Paata As ft. someone", "---", "Intro", "—"]);
  });

  it("takes the tail of 'if you play with capo,'", () => {
    const lines = [lyric("if you play with capo,"), lyric("6th (transpose to Aminor)"), lyric("---"), lyric("Intro")];
    expect(stripCapoNotes(lines)).toEqual([lines[3]]);
  });

  it("removes original-key and transpose notes in the opening", () => {
    const lines = [lyric("Played with capo on 1st, Aminor"), lyric("Original Key Bbm"), sung("Am | G", "—")];
    expect(stripCapoNotes(lines)).toEqual([lines[2]]);
  });

  it("removes a capo note in the middle of a song", () => {
    const lines = [sung("Am", "first line"), lyric("Place the capo on 2nd fret"), sung("G", "second line")];
    expect(stripCapoNotes(lines)).toEqual([lines[0], lines[2]]);
  });

  it("keeps other notes, section names and lyrics", () => {
    const lines = [
      lyric("Live acoustic version"),
      lyric("Intro"),
      sung("Am", "A"),
      lyric("Chorus"),
      lyric("Transpose nowana adare"),
      lyric("A"),
    ];
    expect(stripCapoNotes(lines)).toEqual(lines);
  });

  it("keeps a line with chords even if its words mention a capo", () => {
    const lines = [sung("Am G", "capo eka dala")];
    expect(stripCapoNotes(lines)).toEqual(lines);
  });

  it("does not take words that only contain the letters", () => {
    const lines = [lyric("Kapothi apeksha"), lyric("Escapology"), sung("C", "x")];
    expect(stripCapoNotes(lines)).toEqual(lines);
  });
});
