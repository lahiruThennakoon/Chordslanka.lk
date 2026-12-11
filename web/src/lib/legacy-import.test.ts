import { describe, expect, it } from "vitest";
import { parseLegacyFilename } from "./legacy-import";

describe("parseLegacyFilename", () => {
  it("splits artist and title on a dash", () => {
    expect(parseLegacyFilename("Amaradeva - Sasara Wasana Thuru.pdf")).toEqual({
      artist: "Amaradeva",
      title: "Sasara Wasana Thuru",
    });
  });

  it("treats underscores as spaces", () => {
    expect(parseLegacyFilename("Amaradeva_-_Ratna_Deepa.jpg")).toEqual({
      artist: "Amaradeva",
      title: "Ratna Deepa",
    });
  });

  it("leaves the artist blank when there is no separator", () => {
    expect(parseLegacyFilename("Bambareku Awai.pdf")).toEqual({
      artist: "",
      title: "Bambareku Awai",
    });
  });

  it("keeps later dashes in the title", () => {
    expect(parseLegacyFilename("Sunil - Mal - Hathak.pdf")).toEqual({
      artist: "Sunil",
      title: "Mal - Hathak",
    });
  });

  it("ignores a hyphen without surrounding spaces", () => {
    expect(parseLegacyFilename("Re-Mix.pdf")).toEqual({
      artist: "",
      title: "Re-Mix",
    });
  });

  it("returns blanks for a nameless file", () => {
    expect(parseLegacyFilename(".pdf")).toEqual({ artist: "", title: "" });
  });
});
