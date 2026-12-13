import { describe, expect, it } from "vitest";
import { initials, keyTile, nameHue } from "./tint";

describe("keyTile", () => {
  it("shortens major and minor keys", () => {
    expect(keyTile("G Major").label).toBe("G");
    expect(keyTile("A Minor").label).toBe("Am");
    expect(keyTile("F#m").label).toBe("F#m");
    expect(keyTile("Bb").label).toBe("Bb");
  });

  it("has no hue for a missing or unreadable key", () => {
    expect(keyTile(null)).toEqual({ label: "♪", hue: null });
    expect(keyTile("unknown")).toEqual({ label: "♪", hue: null });
  });

  it("gives enharmonic keys one hue and neighbours on the circle of fifths close hues", () => {
    expect(keyTile("C# Major").hue).toBe(keyTile("Db Major").hue);
    const c = keyTile("C Major").hue!;
    const g = keyTile("G Major").hue!;
    expect((g - c + 360) % 360).toBe(30);
  });
});

describe("nameHue", () => {
  it("is steady and ignores case and outer spaces", () => {
    expect(nameHue("Milton Perera")).toBe(nameHue("  milton perera "));
    expect(nameHue("Milton Perera")).toBeGreaterThanOrEqual(0);
    expect(nameHue("Milton Perera")).toBeLessThan(360);
  });
});

describe("initials", () => {
  it("takes the first letters of the first two words", () => {
    expect(initials("Milton Perera")).toBe("MP");
    expect(initials("rookantha")).toBe("R");
    expect(initials("A B C")).toBe("AB");
    expect(initials("  ")).toBe("?");
  });
});
