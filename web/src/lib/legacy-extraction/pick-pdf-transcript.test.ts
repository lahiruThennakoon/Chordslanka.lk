import { describe, expect, it } from "vitest";
import {
  pickPdfTranscript,
  sinhalaTranscriptAgreement,
} from "./pick-pdf-transcript";

describe("sinhalaTranscriptAgreement", () => {
  it("detects mismatched PDF cmap vs raster", () => {
    const embedded = "සිත හීයේ රනෙට පිවිසුනාදෝ\nඈත එපිට ගියාදෝ";
    const raster = "සිත හීයේ ලංනනට පිවිසුනාදෝ\nඈත එපිට ගිරිකුළුලෙට ගියාදෝ";
    expect(sinhalaTranscriptAgreement(embedded, raster)).toBeLessThan(0.62);
  });
});

describe("pickPdfTranscript", () => {
  it("prefers raster when embedded cmap disagrees", () => {
    const embedded =
      "සිත හීයේ රනෙට පිවිසුනාදෝ\nඈත එපිට ගිරිකුළුටෙ ගියාදෝ";
    const raster = {
      text: "සිත හීයේ ලංනනට පිවිසුනාදෝ\nඈත එපිට ගිරිකුළුලෙට ගියාදෝ",
      engine: "tesseract" as const,
      sinhalaLetters: 40,
    };
    const picked = pickPdfTranscript(embedded, raster);
    expect(picked.text).toContain("ලංනනට");
    expect(picked.meta).toContain("raster:");
  });
});