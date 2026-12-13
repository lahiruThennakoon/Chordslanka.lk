import { describe, expect, it } from "vitest";
import { splitBars, toBarLines } from "./bar-rows";

describe("splitBars", () => {
  it("splits on bar lines, single or double", () => {
    expect(splitBars("|Am | - | C | - |")).toEqual(["Am", "-", "C", "-"]);
    expect(splitBars("||Am |Dm | Am |Ebdim||")).toEqual(["Am", "Dm", "Am", "Ebdim"]);
    expect(splitBars(" | G | - |")).toEqual(["G", "-"]);
  });

  it("splits a slash progression but not a slash chord", () => {
    expect(splitBars("G / Em / G / Em")).toEqual(["G", "Em", "G", "Em"]);
    expect(splitBars("- / - / -")).toEqual(["-", "-", "-"]);
    expect(splitBars("G/B  C")).toBeNull();
  });

  it("leaves a plain chord row alone", () => {
    expect(splitBars("C        G     D")).toBeNull();
  });
});

describe("the BAR marker", () => {
  it("turns a plain chord row into one bar per chord", () => {
    expect(splitBars("G D C D G BAR")).toEqual(["G", "D", "C", "D", "G"]);
    expect(splitBars("G   D   C  bar")).toEqual(["G", "D", "C"]);
    expect(toBarLines(["G D C D G BAR"])).toEqual([["G", "D", "C", "D", "G"]]);
  });

  it("is not needed, and does no harm, on a row with bar lines", () => {
    expect(splitBars("| G | - | BAR")).toEqual(["G", "-"]);
  });
});

describe("toBarLines", () => {
  it("breaks eight bars into two lines of four", () => {
    expect(toBarLines(["|Am | - | C | - |Am | - | C | - |", "| F |Am | G |Am |"])).toEqual([
      ["Am", "-", "C", "-"],
      ["Am", "-", "C", "-"],
      ["F", "Am", "G", "Am"],
    ]);
  });

  it("gives up when any row is not a progression", () => {
    expect(toBarLines(["|Am | - |", "C   G"])).toBeNull();
  });
});
