import { describe, expect, it } from "vitest";
import {
  isChordOnlyPlaceholder,
  isDividerLine,
  parseSongContent,
} from "./song-content";
import { parseMonospaceChordSheet } from "./legacy-extraction/parse-monospace-chord-sheet";

describe("isDividerLine", () => {
  it("accepts dash runs of three or more", () => {
    expect(isDividerLine("---")).toBe(true);
    expect(isDividerLine("-----------------")).toBe(true);
    expect(isDividerLine("  ---  ")).toBe(true);
  });

  it("rejects chords, bar lines and the chord-only placeholder", () => {
    expect(isDividerLine("—")).toBe(false);
    expect(isDividerLine("|Cm | - | F |G/Cm|")).toBe(false);
    expect(isDividerLine("F  Bb  Cm")).toBe(false);
  });
});

describe("isChordOnlyPlaceholder", () => {
  it("matches the em dash the parser emits", () => {
    expect(isChordOnlyPlaceholder("—")).toBe(true);
    expect(isChordOnlyPlaceholder("---")).toBe(false);
  });
});

describe("divider round trip", () => {
  it("survives the OCR transcript parser and schema validation", () => {
    const content = parseMonospaceChordSheet(
      ["INTRO", "---", "Cm    F", "බඹරෙකු ආවයි"].join("\n"),
    );
    const dividers = content.lines.filter((line) => isDividerLine(line.lyric));
    expect(dividers).toHaveLength(1);
    expect(parseSongContent(content).lines.length).toBe(content.lines.length);
  });
});