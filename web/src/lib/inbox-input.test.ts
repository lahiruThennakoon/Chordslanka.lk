import { describe, expect, it } from "vitest";
import { parseSongFeedback, parseSongRequest } from "./inbox-input";

describe("parseSongRequest", () => {
  it("trims fields and turns blanks into null", () => {
    expect(
      parseSongRequest({ title: "  Sihina   Dew Duwe ", artistName: " ", note: "", requesterName: "Nimal" }),
    ).toEqual({
      ok: true,
      value: { title: "Sihina Dew Duwe", artistName: null, note: null, requesterName: "Nimal" },
    });
  });

  it("needs a title", () => {
    expect(parseSongRequest({ title: "   " })).toEqual({ ok: false, error: "missing_title" });
  });

  it("rejects overlong input", () => {
    expect(parseSongRequest({ title: "x".repeat(201) })).toEqual({ ok: false, error: "too_long" });
    expect(parseSongRequest({ title: "ok", note: "x".repeat(2001) })).toEqual({
      ok: false,
      error: "too_long",
    });
  });
});

describe("parseSongFeedback", () => {
  it("keeps line breaks in the message", () => {
    expect(parseSongFeedback({ message: "Line 3\r\n\r\n\r\n\r\nshould be Am", reporterName: "" })).toEqual({
      ok: true,
      value: { message: "Line 3\n\nshould be Am", reporterName: null },
    });
  });

  it("needs a message", () => {
    expect(parseSongFeedback({ message: " \n " })).toEqual({ ok: false, error: "missing_message" });
  });
});
