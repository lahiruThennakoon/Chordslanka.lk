import { describe, expect, it } from "vitest";
import {
  capoFretFor,
  capoFrets,
  capoView,
  chordEase,
  easyCapoFret,
  fretForShapeFamily,
  isOpenShapeKey,
  shapeFamilyOf,
  soundingKeyOf,
} from "./capo";

describe("capoView", () => {
  it("shows the sounding chords when a capo sheet is played without one", () => {
    // Written as Em shapes with a capo on the first fret: it sounds in Fm.
    expect(capoView("Em", 1, 0, 0)).toEqual({ soundingKey: "Fm", shapeKey: "Fm", chordShift: 1, flats: true });
  });

  it("gives the sheet as written at its own capo position", () => {
    expect(capoView("Em", 1, 0, 1)).toEqual({ soundingKey: "Fm", shapeKey: "Em", chordShift: 0, flats: false });
  });

  it("moves shapes down one for each fret on a sheet written without a capo", () => {
    const view = capoView("G Major", 0, 0, 3);
    expect(view.soundingKey).toBe("G Major");
    expect(view.shapeKey).toBe("E Major");
    expect(view.chordShift).toBe(-3);
  });

  it("lets transposing move the sound and the shapes together", () => {
    const view = capoView("Am", 0, 2, 2);
    expect(view.soundingKey).toBe("Bm");
    expect(view.shapeKey).toBe("Am");
    expect(view.chordShift).toBe(0);
  });

  it("spells each key its own way", () => {
    // Sounds in Bb minor (flats); the shapes are A minor.
    const view = capoView("Am", 1, 0, 1);
    expect(view.soundingKey).toBe("Bbm");
    expect(view.shapeKey).toBe("Am");
  });
});

describe("capoFrets", () => {
  it("offers no capo through the ninth fret", () => {
    expect(capoFrets(0)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("includes a higher written capo", () => {
    expect(capoFrets(10).at(-1)).toBe(10);
  });
});

describe("easyCapoFret", () => {
  it("finds the capo a barre-chord song was written for", () => {
    // Fm Eb Db Bbm Cm are Em D C Am Bm one fret down.
    expect(easyCapoFret(["Fm", "Eb", "Db", "Bbm", "Cm"])).toBe(1);
  });

  it("leaves a song of open chords without a capo", () => {
    expect(easyCapoFret(["G", "Em", "C", "D"])).toBe(0);
    expect(easyCapoFret(["Am", "Dm", "E7", "G"])).toBe(0);
  });

  it("prefers the lower of two equally easy frets", () => {
    // Bb Eb F: capo 1 gives A D E, capo 3 gives G C D; both are all open.
    expect(easyCapoFret(["Bb", "Eb", "F"])).toBe(1);
  });

  it("gives zero when there are no chords", () => {
    expect(easyCapoFret([])).toBe(0);
  });
});

describe("chordEase", () => {
  it("rates open shapes above barre chords, whatever the spelling", () => {
    expect(chordEase("Em")).toBe(1);
    expect(chordEase("G/B")).toBe(1);
    expect(chordEase("F")).toBe(0.5);
    expect(chordEase("Bb")).toBe(0);
    expect(chordEase("C#m")).toBe(0);
  });
});

describe("capoFretFor and soundingKeyOf", () => {
  it("puts the capo where each mode says", () => {
    expect(capoFretFor("original", 2, 4, 6)).toBe(2);
    expect(capoFretFor("easy", 2, 4, 6)).toBe(4);
    expect(capoFretFor("none", 2, 4, 6)).toBe(0);
    expect(capoFretFor("custom", 2, 4, 6)).toBe(6);
  });

  it("names the key a capo song sounds in", () => {
    expect(soundingKeyOf("Em", 1)).toBe("Fm");
    expect(soundingKeyOf("G", null)).toBe("G");
    expect(soundingKeyOf(null, 3)).toBeNull();
  });
});

describe("shape families", () => {
  it("treats a minor key and its relative major as one family of shapes", () => {
    expect(shapeFamilyOf("Am")).toBe(0);
    expect(shapeFamilyOf("C")).toBe(0);
    expect(shapeFamilyOf("C Major")).toBe(0);
    expect(shapeFamilyOf("Em")).toBe(7);
    expect(shapeFamilyOf("G")).toBe(7);
    expect(shapeFamilyOf("")).toBeNull();
  });

  it("finds the fret that gives a song the player's shapes", () => {
    // Am shapes for a song in Dm: capo on the fifth fret.
    expect(fretForShapeFamily("Dm", shapeFamilyOf("Am")!)).toBe(5);
    // The same family for a major song means C shapes: Eb needs the third fret.
    expect(fretForShapeFamily("Eb Major", shapeFamilyOf("Am")!)).toBe(3);
    expect(fretForShapeFamily("Am", shapeFamilyOf("Am")!)).toBe(0);
    expect(fretForShapeFamily("", 0)).toBeNull();
  });
});

describe("isOpenShapeKey", () => {
  it("accepts the keys played with open chords and no others", () => {
    for (const key of ["Am", "Em", "Dm", "C", "G Major", "D", "A", "E"]) expect(isOpenShapeKey(key)).toBe(true);
    for (const key of ["Gm", "Bm", "F#m", "F", "Bb", "Eb Major", ""]) expect(isOpenShapeKey(key)).toBe(false);
  });
});
