import { describe, expect, it } from "vitest";
import {
  isChordProgressionRow,
  needsProgressionRepair,
  repairChordProgressions,
} from "./repair-chord-progressions";

describe("isChordProgressionRow", () => {
  it("accepts a bracketed progression", () => {
    expect(isChordProgressionRow("Cho:-[[G/-/Am/-/D/-/G/-/-/]]")).toBe(true);
  });

  it("rejects a chord row sitting above a lyric", () => {
    expect(isChordProgressionRow("G        Am       D          G")).toBe(false);
  });

  it("rejects a lyric line that ends in slashes", () => {
    expect(
      isChordProgressionRow("චංඩිකමට රංඩුවක් වෙලා පුංචි පුතා ඉන්නෙ හැංඟිලා..../ /"),
    ).toBe(false);
  });
});

describe("needsProgressionRepair", () => {
  it("flags a progression read as Sinhala letters", () => {
    expect(needsProgressionRepair("Cho :-[[ල/-/74/-/0/-/ල/-/-/1]")).toBe(true);
  });

  it("ignores a clean transcript", () => {
    expect(needsProgressionRepair("Cho:-[[G/-/Am/-/D/-/G/-/-/]]")).toBe(false);
  });
});

describe("repairChordProgressions", () => {
  const primary = [
    "Intro:-[[G/D/-/Em/-/DIC/G/]]",
    "G                           Am D                             G",
    "චංඩිකමට රංඩුවක් වෙලා පුංචි පුතා ඉන්නෙ හැංඟිලා..../ /",
    "Cho :-[[ල/-/74/-/0/-/ල/-/-/1]",
  ].join("\n");

  const latin = [
    "Intro:-[[G/D/-/Em/-/DIC/G/]]",
    "G                           Am D                             G",
    "DoBIDRO Ocf)D DEI 8308 83 96D BoE ED..../ /",
    "Cho:-[[G/-/Am/-I/D/-/1G/-/-1]]",
  ].join("\n");

  it("takes only the garbled progression from the English pass", () => {
    const result = repairChordProgressions(primary, latin);
    expect(result.repaired).toBe(1);
    expect(result.text.split("\n")[3]).toBe("Cho:-[[G/-/Am/-I/D/-/1G/-/-1]]");
  });

  it("leaves the lyric and its chord row untouched", () => {
    const rows = repairChordProgressions(primary, latin).text.split("\n");
    expect(rows[1]).toBe(
      "G                           Am D                             G",
    );
    expect(rows[2]).toBe("චංඩිකමට රංඩුවක් වෙලා පුංචි පුතා ඉන්නෙ හැංඟිලා..../ /");
  });

  it("changes nothing when the passes disagree on progression count", () => {
    const result = repairChordProgressions(primary, "Cho:-[[G/-/Am/-/D/-/G/]]");
    expect(result.repaired).toBe(0);
    expect(result.text).toBe(primary);
  });
});
