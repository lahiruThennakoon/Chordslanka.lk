import { describe, expect, it } from "vitest";
import {
  escapeIlikePattern,
  normalizeSearchQuery,
  toIlikeContains,
} from "./search-query";

describe("normalizeSearchQuery", () => {
  it("rejects empty and single character", () => {
    expect(normalizeSearchQuery("")).toBeNull();
    expect(normalizeSearchQuery("  a ")).toBeNull();
  });

  it("accepts trimmed query from 2 chars", () => {
    expect(normalizeSearchQuery("  ab  ")).toBe("ab");
  });
});

describe("escapeIlikePattern", () => {
  it("escapes wildcards", () => {
    expect(toIlikeContains("100%")).toBe("%100\\%%");
    expect(escapeIlikePattern("a_b")).toBe("a\\_b");
  });
});