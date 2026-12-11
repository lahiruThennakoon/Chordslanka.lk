import { describe, expect, it } from "vitest";
import {
  parseMonospaceChordSheet,
  pickBestStructuredContent,
  scoreTranscriptParse,
} from "./parse-monospace-chord-sheet";

const SAMPLE = `INTRO
|Cm | + | + | + |
|Cm | - | F |G/Cm|
      Cm             F
බඹරෙකු ආවයි නිරිත දිගේයා
F           Bb            Cm
හද පෑරුවයි මියුරු රසේයා
F
මල් පරවුවයි - සෝකෙන් බෝමා
F        Bb               Cm
කඳුළු ගැලුවයි එලෝ ගැඹේයා//`;

describe("parseMonospaceChordSheet", () => {
  it("pairs chord rows with Sinhala lyrics and keeps intro bars", () => {
    const parsed = parseMonospaceChordSheet(SAMPLE);
    expect(parsed.lines.some((l) => l.lyric === "INTRO")).toBe(true);
    expect(
      parsed.lines.some(
        (l) => l.chords?.includes("|Cm") && l.lyric === "—",
      ),
    ).toBe(true);
    const firstVerse = parsed.lines.find((l) =>
      l.lyric.includes("බඹරෙකු ආවයි"),
    );
    expect(firstVerse?.chords).toContain("Cm");
    expect(firstVerse?.lyric).toContain("නිරිත දිගේයා");
    expect(
      parsed.lines.some((l) => l.lyric.includes("කඳුළු ගැලුවයි")),
    ).toBe(true);
  });

  it("scores high on a faithful transcript", () => {
    const parsed = parseMonospaceChordSheet(SAMPLE);
    expect(scoreTranscriptParse(SAMPLE, parsed)).toBeGreaterThan(0.85);
  });

  it("prefers content that preserves more Sinhala from transcript", () => {
    const parsed = parseMonospaceChordSheet(SAMPLE);
    const garbled = {
      version: 1 as const,
      lines: [{ lyric: "wrong text", chords: "Cm" }],
    };
    const best = pickBestStructuredContent(SAMPLE, [garbled, parsed]);
    expect(best.lines.some((l) => l.lyric.includes("බඹරෙකු"))).toBe(true);
  });
});