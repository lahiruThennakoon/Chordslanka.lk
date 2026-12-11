import { describe, expect, it } from "vitest";
import { alignChordsToLyric } from "./chord-alignment";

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
