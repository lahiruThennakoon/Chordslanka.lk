import { describe, expect, it } from "vitest";
import { parseSongDetails } from "./song-details";

describe("parseSongDetails", () => {
  it("accepts everything empty", () => {
    expect(parseSongDetails({})).toEqual({
      ok: true,
      details: { keySignature: null, beat: null, tempoBpm: null, capo: null },
    });
  });

  it("tidies what was typed", () => {
    expect(
      parseSongDetails({ keySignature: " D major ", beat: " 4 / 4 ", tempoBpm: "96", capo: "2" }),
    ).toEqual({
      ok: true,
      details: { keySignature: "D major", beat: "4/4", tempoBpm: 96, capo: 2 },
    });
  });

  it("treats capo 0 as no capo", () => {
    const result = parseSongDetails({ capo: "0" });
    expect(result.ok && result.details.capo).toBe(null);
  });

  it("rejects values a player could not use", () => {
    expect(parseSongDetails({ beat: "fast" })).toEqual({ ok: false, error: "invalid_beat" });
    expect(parseSongDetails({ beat: "4/5" })).toEqual({ ok: false, error: "invalid_beat" });
    expect(parseSongDetails({ tempoBpm: "10" })).toEqual({ ok: false, error: "invalid_tempo" });
    expect(parseSongDetails({ tempoBpm: "quick" })).toEqual({ ok: false, error: "invalid_tempo" });
    expect(parseSongDetails({ capo: "15" })).toEqual({ ok: false, error: "invalid_capo" });
  });
});
