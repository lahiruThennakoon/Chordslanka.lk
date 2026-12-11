import { describe, expect, it } from "vitest";
import { __testing } from "./pdf-text-layout";

const {
  renderRow,
  dedentChordLyricPairs,
  rowCharPositions,
  renderChordRowOverLyric,
} = __testing;

describe("renderRow", () => {
  it("places items at monospace columns from their x position", () => {
    const row = [
      { str: "Cm", x: 45.24, y: 663.1, width: 17.56, fontSize: 15.96 },
      { str: " ", x: 62.8, y: 663.1, width: 79.18, fontSize: 15.96 },
      { str: "F", x: 141.98, y: 663.1, width: 8.78, fontSize: 15.96 },
    ];
    expect(renderRow(row, 45.24, 8.78)).toBe("Cm         F");
  });
});

describe("renderChordRowOverLyric", () => {
  // Sinhala glyphs are twice the width of the chord font here, so a chord at
  // x=120 sits over character 10 of the lyric, not character 20.
  const lyricRow = [
    { str: "අආඇඈඉඊඋඌඑඒඓඔඕඖකඛගඝඞච", x: 20, y: 100, width: 200, fontSize: 16 },
  ];

  it("indexes chords by the lyric character under them", () => {
    const chordRow = [
      { str: "G", x: 20, y: 120, width: 9, fontSize: 16 },
      { str: "D", x: 120, y: 120, width: 9, fontSize: 16 },
    ];
    expect(renderChordRowOverLyric(chordRow, rowCharPositions(lyricRow))).toBe(
      "G         D",
    );
  });

  it("keeps a chord left of the lyric at column zero", () => {
    const chordRow = [{ str: "G", x: 5, y: 120, width: 9, fontSize: 16 }];
    expect(renderChordRowOverLyric(chordRow, rowCharPositions(lyricRow))).toBe(
      "G",
    );
  });
});

describe("dedentChordLyricPairs", () => {
  it("shifts a chord row and its lyric together", () => {
    const lines = ["    Cm         F", "    බඹරෙකු ආවයි"];
    expect(dedentChordLyricPairs(lines)).toEqual([
      "Cm         F",
      "බඹරෙකු ආවයි",
    ]);
  });

  it("leaves rows without a lyric beneath untouched", () => {
    const lines = ["   |Cm | F |", "   |Cm | G |"];
    expect(dedentChordLyricPairs(lines)).toEqual(lines);
  });
});