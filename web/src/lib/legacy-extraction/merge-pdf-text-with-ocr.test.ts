import { describe, expect, it } from "vitest";
import {
  cleanOcrLyricLine,
  hasBrokenCmapGlyphs,
  isSinhalaLyricLine,
  mergePdfTextWithOcr,
} from "./merge-pdf-text-with-ocr";

const EMBEDDED = `INTRO
|Cm | + | + | + |
Cm           F
බඹරරකු ආලයි නිරිත දිරේයා
F         Bb        Cm
හද පෑරූලයි මියුරු රර ේ යා`;

const OCR = `711100
[0 | 4 | 7 | * |
(ෲ              මි
බඹරෙකු ආවයි නිරිත දිගේයා
|          0              ලෑ
හද පෑරූවයි මියුරු රසේයා`;

describe("isSinhalaLyricLine", () => {
  it("accepts lyric rows and rejects chord noise", () => {
    expect(isSinhalaLyricLine("බඹරෙකු ආවයි නිරිත දිගේයා")).toBe(true);
    expect(isSinhalaLyricLine("|[ෲ | ~ | £ |6/(|")).toBe(false);
    expect(isSinhalaLyricLine("|Cm | + | + | + |")).toBe(false);
  });
});

describe("mergePdfTextWithOcr", () => {
  it("keeps embedded chords and swaps in OCR Sinhala", () => {
    const result = mergePdfTextWithOcr(EMBEDDED, OCR);
    expect(result.replacedLines).toBe(2);
    expect(result.text).toContain("|Cm | + | + | + |");
    expect(result.text).toContain("බඹරෙකු ආවයි නිරිත දිගේයා");
    expect(result.text).not.toContain("බඹරරකු ආලයි");
  });
});

describe("cleanOcrLyricLine", () => {
  it("strips zero-width joiners", () => {
    expect(cleanOcrLyricLine("මල්\u200cපැණි")).toBe("මල්පැණි");
  });

  it("repairs split o-vowel signs", () => {
    expect(cleanOcrLyricLine("ද\u0DDC\u0DD9")).toBe("ද\u0DDD");
  });
});

describe("hasBrokenCmapGlyphs", () => {
  it("flags unassigned Sinhala codepoints from bad cmaps", () => {
    expect(hasBrokenCmapGlyphs("ර඼නෙට")).toBe(true);
    expect(hasBrokenCmapGlyphs("ලෙනකට")).toBe(false);
  });
});