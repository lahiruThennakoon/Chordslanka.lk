import { describe, expect, it } from "vitest";
import {
  normalizeExtractedContent,
  parseExtractionResponseText,
} from "./parse-extraction-response";

describe("parseExtractionResponseText", () => {
  it("parses raw JSON", () => {
    const result = parseExtractionResponseText(
      JSON.stringify({
        version: 1,
        lines: [{ lyric: "hello", chords: "Am" }],
      }),
    );
    expect(result?.lines[0]?.lyric).toBe("hello");
  });

  it("drops placeholder lyric lines", () => {
    const result = normalizeExtractedContent({
      version: 1,
      lines: [
        { lyric: "Lyric line", chords: "Cm" },
        { lyric: "බඹරෙකු ආවයි", chords: "Cm F" },
      ],
    });
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0]?.lyric).toContain("බඹරෙකු");
  });

  it("parses fenced JSON", () => {
    const result = parseExtractionResponseText(
      'Here:\n```json\n{"version":1,"lines":[{"lyric":"a"}]}\n```',
    );
    expect(result?.lines).toHaveLength(1);
  });
});