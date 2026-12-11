import { describe, expect, it } from "vitest";
import {
  mergePdfTextWithOcr,
  rescaleChordColumns,
} from "./merge-pdf-text-with-ocr";

describe("rescaleChordColumns", () => {
  it("moves chords in step with a longer lyric", () => {
    expect(rescaleChordColumns("A    B", 10, 20)).toBe("A         B");
  });

  it("moves chords in step with a shorter lyric", () => {
    expect(rescaleChordColumns("A         B", 20, 10)).toBe("A    B");
  });

  it("leaves chords alone when the length is unchanged", () => {
    expect(rescaleChordColumns("A    B", 10, 10)).toBe("A    B");
  });
});

describe("mergePdfTextWithOcr", () => {
  it("keeps chords over the same syllables after replacing the lyric", () => {
    const embedded = ["A    B", "කකක කකක කකක"].join("\n");
    const ocr = ["ගගගගගග ගගගගගග ගගගගගග"].join("\n");
    const result = mergePdfTextWithOcr(embedded, ocr);
    const [chords, lyric] = result.text.split("\n");

    expect(result.replacedLines).toBe(1);
    expect(lyric).toBe("ගගගගගග ගගගගගග ගගගගගග");
    // The lyric roughly doubled in length, so B moves out with it.
    expect(chords!.indexOf("B")).toBeGreaterThan(5);
  });
});
