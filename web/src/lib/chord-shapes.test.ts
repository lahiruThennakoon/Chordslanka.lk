import { describe, expect, it } from "vitest";
import { chordNotes, chordPitchClasses, guitarShape, parseChord } from "./chord-shapes";

const shape = (name: string) => guitarShape(parseChord(name)!)?.frets.map((f) => (f < 0 ? "x" : f)).join("");

describe("parseChord", () => {
  it("reads the root and quality", () => {
    expect(parseChord("F#m7")).toMatchObject({ root: "F#", quality: "m7", spoken: "F# minor seventh", exact: true });
    expect(parseChord("Ebdim")).toMatchObject({ root: "Eb", quality: "dim" });
    expect(parseChord("G/B")).toMatchObject({ root: "G", quality: "", name: "G" });
    expect(parseChord("Dsus")).toMatchObject({ quality: "sus4" });
  });

  it("falls back to the triad for a quality it does not know", () => {
    expect(parseChord("Am11")).toMatchObject({ quality: "m", exact: false });
    expect(parseChord("C13")).toMatchObject({ quality: "", exact: false });
  });

  it("rejects what is not a chord", () => {
    expect(parseChord("Hm")).toBeNull();
  });
});

describe("chord notes", () => {
  it("spells the notes from the root", () => {
    expect(chordNotes(parseChord("C")!)).toEqual(["C", "E", "G"]);
    expect(chordNotes(parseChord("Am7")!)).toEqual(["A", "C", "E", "G"]);
    expect(chordNotes(parseChord("Bb")!)).toEqual(["Bb", "D", "F"]);
    expect(chordPitchClasses(parseChord("D")!)).toEqual([2, 6, 9]);
  });
});

describe("guitarShape", () => {
  it("uses the open shape when there is one", () => {
    expect(shape("C")).toBe("x32010");
    expect(shape("G")).toBe("320003");
    expect(shape("Am")).toBe("x02210");
    expect(shape("D7")).toBe("xx0212");
  });

  it("builds barre shapes for the rest", () => {
    expect(shape("F")).toBe("133211");
    expect(shape("Bm")).toBe("x24432");
    expect(shape("F#m")).toBe("244222");
    expect(shape("Bb")).toBe("x13331");
    expect(shape("C#m7")).toBe("x46454");
    expect(guitarShape(parseChord("F")!)?.barre).toBe(1);
  });

  it("finds the same shape for a flat and its sharp", () => {
    expect(shape("Eb")).toBe(shape("D#"));
    expect(shape("Ebdim")).toBe("x6787x");
  });
});
