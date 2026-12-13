import { describe, expect, it } from "vitest";
import { transposeChord, transposeChordRow, transposeKeyLabel } from "./transpose";

describe("transposeChord", () => {
  it("moves the root and keeps the quality", () => {
    expect(transposeChord("Am", 2)).toBe("Bm");
    expect(transposeChord("F#m7", 1)).toBe("Gm7");
    expect(transposeChord("C", -1)).toBe("B");
    expect(transposeChord("Ebdim", 2)).toBe("Fdim");
    expect(transposeChord("Bb", 1)).toBe("B");
    expect(transposeChord("G/B", 2)).toBe("A/C#");
  });

  it("leaves words alone", () => {
    expect(transposeChord("Eya", 2)).toBe("Eya");
  });

  it("comes back to the start after twelve steps", () => {
    expect(transposeChord("C#m", 12)).toBe("C#m");
  });
});

describe("transposeChordRow", () => {
  it("keeps every chord in its column", () => {
    expect(transposeChordRow("D           G", 2)).toBe("E           A");
    expect(transposeChordRow("        C         G      E", 2)).toBe(
      "        D         A      F#",
    );
  });

  it("pushes a neighbour only when a longer chord would touch it", () => {
    expect(transposeChordRow("C D", 1)).toBe("C# D#");
  });

  it("transposes chords inside brackets", () => {
    expect(transposeChordRow("G   (G/Ab/Am)", 2)).toBe("A   (A/Bb/Bm)");
  });

  it("transposes bar rows and keeps the bar lines", () => {
    expect(transposeChordRow("|Am | - | C | - |", 2)).toBe("|Bm | - | D | - |");
    expect(transposeChordRow("G / Em / G", 2)).toBe("A / F#m / A");
  });
});

describe("transposeKeyLabel", () => {
  it("moves the key and keeps the wording", () => {
    expect(transposeKeyLabel("D Major", 2)).toBe("E Major");
    expect(transposeKeyLabel("A minor", -2)).toBe("G minor");
    expect(transposeKeyLabel("unknown", 2)).toBe("unknown");
  });
});

describe("spelling in the new key", () => {
  it("writes flat keys with flats", async () => {
    const { keyUsesFlats } = await import("./transpose");
    expect(keyUsesFlats("F Major")).toBe(true);
    expect(keyUsesFlats("D minor")).toBe(true);
    expect(keyUsesFlats("Dm")).toBe(true);
    expect(keyUsesFlats("D Major")).toBe(false);
    expect(keyUsesFlats("A minor")).toBe(false);
    expect(transposeChordRow("|Am | F | C |", 5, true)).toBe("|Dm | Bb| F |");
    expect(transposeChordRow("|Am | F | C |", 5, false)).toBe("|Dm | A#| F |");
  });
});
