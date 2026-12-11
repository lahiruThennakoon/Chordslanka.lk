import { describe, expect, it } from "vitest";
import { sanitizeOcrTranscript, scoreTranscriptQuality } from "./sanitize-ocr-text";

describe("sanitizeOcrTranscript", () => {
  it("removes replacement glyphs", () => {
    const raw = "සිත\uFFFDහීයේ";
    expect(sanitizeOcrTranscript(raw)).toBe("සිතහීයේ");
  });
});

describe("scoreTranscriptQuality", () => {
  it("prefers clean Sinhala over corrupted", () => {
    const good = scoreTranscriptQuality("සිත හීයේ ලංනනට පිවිසුනාරදෝ");
    const bad = scoreTranscriptQuality("සිත හීයේ ර\uFFFDනෙට පිවිසුනාරදෝ");
    expect(good).toBeGreaterThan(bad);
  });
});
