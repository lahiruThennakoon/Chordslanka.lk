import { describe, expect, it } from "vitest";
import { parseSongContent, songContentSchema } from "./song-content";

describe("songContentSchema", () => {
  it("accepts version 1 lines", () => {
    const data = {
      version: 1 as const,
      lines: [{ lyric: "Hello", chords: "C" }],
    };
    expect(songContentSchema.parse(data)).toEqual(data);
  });

  it("falls back on invalid json", () => {
    expect(parseSongContent({ version: 2 })).toEqual({ version: 1, lines: [] });
  });
});