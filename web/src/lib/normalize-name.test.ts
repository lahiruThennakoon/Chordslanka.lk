import { describe, expect, it } from "vitest";
import { normalizeName } from "./normalize-name";

describe("normalizeName", () => {
  it("lowercases and trims", () => {
    expect(normalizeName("  Sunil  ")).toBe("sunil");
  });

  it("collapses whitespace", () => {
    expect(normalizeName("W  D   Amaradeva")).toBe("w d amaradeva");
  });
});