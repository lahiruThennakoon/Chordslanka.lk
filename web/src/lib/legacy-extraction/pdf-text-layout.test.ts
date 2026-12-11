import { describe, expect, it } from "vitest";
import { __testing } from "./pdf-text-layout";

const { renderRow, dedentChordLyricPairs } = __testing;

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