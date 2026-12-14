import { describe, expect, it } from "vitest";
import { toWrapChunks, alignChordsToLyric } from "./chord-alignment";

describe("alignChordsToLyric", () => {
  it("splits the lyric at each chord column", () => {
    expect(alignChordsToLyric("Cm         F", "බඹරෙකු ආවයි නිරිත දිගේයා")).toEqual([
      { chord: "Cm", text: "බඹරෙකු ආවයි" },
      { chord: "F", text: " නිරිත දිගේයා" },
    ]);
  });

  it("never cuts a consonant away from its vowel sign", () => {
    // Column 2 falls between ක and ේ, which must stay together.
    const [first, second] = alignChordsToLyric("A B", "කේක");
    expect(first).toEqual({ chord: "A", text: "කේ" });
    expect(second).toEqual({ chord: "B", text: "ක" });
  });

  it("keeps lyric text that starts before the first chord", () => {
    expect(alignChordsToLyric("   G", "abcdef")).toEqual([
      { chord: "", text: "abc" },
      { chord: "G", text: "def" },
    ]);
  });

  it("returns one unchorded segment when there are no chords", () => {
    expect(alignChordsToLyric("   ", "lyric")).toEqual([
      { chord: "", text: "lyric" },
    ]);
  });

  it("tolerates chords past the end of a short lyric", () => {
    expect(alignChordsToLyric("A      B", "short")).toEqual([
      { chord: "A", text: "short" },
      { chord: "B", text: "" },
    ]);
  });
});

describe("toWrapChunks", () => {
  const join = (chunks: { text: string }[]) => chunks.map((chunk) => chunk.text).join("");

  it("cuts a segment into words, the chord staying on the first", () => {
    const chunks = toWrapChunks([{ chord: "Am", text: "Sanda eliya  mage " }]);
    expect(chunks).toEqual([
      { chord: "Am", text: "Sanda " },
      { chord: "", text: "eliya  " },
      { chord: "", text: "mage " },
    ]);
  });

  it("keeps enough words under a long chord name that the next chord cannot run into it", () => {
    const chunks = toWrapChunks([{ chord: "F#m7b5", text: "me ge hitha thula" }]);
    expect(chunks[0]).toEqual({ chord: "F#m7b5", text: "me ge hitha " });
    expect(chunks.slice(1)).toEqual([{ chord: "", text: "thula" }]);
  });

  it("loses nothing: the pieces read as the segments did", () => {
    const segments = [
      { chord: "", text: "  Oya " },
      { chord: "G", text: "hinaa wenne" },
      { chord: "D", text: "" },
      { chord: "Em", text: "   " },
    ];
    const chunks = toWrapChunks(segments);
    expect(join(chunks)).toBe(join(segments));
    expect(chunks.filter((chunk) => chunk.chord).map((chunk) => chunk.chord)).toEqual(["G", "D", "Em"]);
  });
});
