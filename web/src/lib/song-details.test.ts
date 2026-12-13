import { describe, expect, it } from "vitest";
import { MAJOR_KEYS, MINOR_KEYS, normalizeKey, parseSongDetails } from "./song-details";

describe("normalizeKey", () => {
  it("matches loosely written keys to the list", () => {
    expect(normalizeKey("D Major")).toBe("D Major");
    expect(normalizeKey("d major")).toBe("D Major");
    expect(normalizeKey("G")).toBe("G Major");
    expect(normalizeKey("A minor")).toBe("A Minor");
    expect(normalizeKey("Am")).toBe("A Minor");
    expect(normalizeKey("A#m")).toBe("Bb Minor");
    expect(normalizeKey("Db")).toBe("C# Major");
  });

  it("gives null for anything that is not a key", () => {
    expect(normalizeKey("fast")).toBeNull();
    expect(normalizeKey("H Major")).toBeNull();
    expect(normalizeKey("D seventh")).toBeNull();
  });

  it("accepts every key it offers", () => {
    for (const key of [...MAJOR_KEYS, ...MINOR_KEYS]) expect(normalizeKey(key)).toBe(key);
    expect(MAJOR_KEYS).toHaveLength(12);
    expect(MINOR_KEYS).toHaveLength(12);
  });
});

describe("parseSongDetails", () => {
  it("accepts everything empty", () => {
    expect(parseSongDetails({})).toEqual({
      ok: true,
      details: { keySignature: null, beat: null, capo: null },
    });
  });

  it("tidies what was entered", () => {
    expect(parseSongDetails({ keySignature: " d major ", beat: " 4 / 4 ", capo: "2" })).toEqual({
      ok: true,
      details: { keySignature: "D Major", beat: "4/4", capo: 2 },
    });
  });

  it("treats capo 0 as no capo", () => {
    const result = parseSongDetails({ capo: "0" });
    expect(result.ok && result.details.capo).toBe(null);
  });

  it("rejects values a player could not use", () => {
    expect(parseSongDetails({ keySignature: "loud" })).toEqual({ ok: false, error: "invalid_key" });
    expect(parseSongDetails({ beat: "fast" })).toEqual({ ok: false, error: "invalid_beat" });
    expect(parseSongDetails({ beat: "4/5" })).toEqual({ ok: false, error: "invalid_beat" });
    expect(parseSongDetails({ capo: "15" })).toEqual({ ok: false, error: "invalid_capo" });
  });
});
