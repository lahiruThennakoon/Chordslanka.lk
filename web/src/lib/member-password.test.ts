import { describe, expect, it } from "vitest";
import { DUMMY_PASSWORD_HASH, hashPassword, verifyPassword } from "./member-password";

describe("member passwords", () => {
  it("verifies the password it hashed and rejects another", async () => {
    const stored = await hashPassword("correct horse battery");
    expect(stored.startsWith("scrypt$16384$")).toBe(true);
    expect(await verifyPassword("correct horse battery", stored)).toBe(true);
    expect(await verifyPassword("correct horse batterz", stored)).toBe(false);
  });

  it("salts every hash", async () => {
    expect(await hashPassword("same password")).not.toBe(await hashPassword("same password"));
  });

  it("treats a malformed or foreign hash as a mismatch", async () => {
    for (const stored of ["", "plain", "md5$1$a$b", "scrypt$1$AAAA$AAAA", "scrypt$16384$$"]) {
      expect(await verifyPassword("anything", stored)).toBe(false);
    }
  });

  it("has a well-formed dummy hash that matches nothing sensible", async () => {
    expect(await verifyPassword("password", DUMMY_PASSWORD_HASH)).toBe(false);
  });
});
