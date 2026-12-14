import { describe, expect, it } from "vitest";
import { normalizeEmail, parseSignIn, parseSignUp, safeNextPath } from "./member-input";

describe("member input", () => {
  it("lower-cases and trims an email, and refuses what is not one", () => {
    expect(normalizeEmail("  Nimal@Example.COM ")).toBe("nimal@example.com");
    for (const bad of ["", "nimal", "nimal@", "@example.com", "a b@example.com", "nimal@example", 42]) {
      expect(normalizeEmail(bad)).toBeNull();
    }
  });

  it("accepts a complete sign-up and tidies the name", () => {
    expect(parseSignUp({ name: "  Nimal   Perera ", email: "N@x.lk", password: "longenough" })).toEqual({
      ok: true,
      value: { name: "Nimal Perera", email: "n@x.lk", password: "longenough" },
    });
  });

  it("refuses a short password, a missing name or a bad email", () => {
    expect(parseSignUp({ name: "Nimal", email: "n@x.lk", password: "short" }).ok).toBe(false);
    expect(parseSignUp({ name: "", email: "n@x.lk", password: "longenough" }).ok).toBe(false);
    expect(parseSignUp({ name: "Nimal", email: "nope", password: "longenough" }).ok).toBe(false);
  });

  it("needs both fields to sign in", () => {
    expect(parseSignIn({ email: "n@x.lk", password: "x" }).ok).toBe(true);
    expect(parseSignIn({ email: "n@x.lk", password: "" }).ok).toBe(false);
    expect(parseSignIn({ email: "nope", password: "x" }).ok).toBe(false);
  });

  it("only follows a path on this site after signing in", () => {
    expect(safeNextPath("/songs/abc")).toBe("/songs/abc");
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil", "/admin", "/api/x", "", undefined]) {
      expect(safeNextPath(bad)).toBe("/favorites");
    }
  });
});
