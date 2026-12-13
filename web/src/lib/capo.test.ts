import { describe, expect, it } from "vitest";
import { capoFrets, capoView } from "./capo";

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
