import { describe, expect, it } from "vitest";
import { safeUploadName, servedType, sniffUpload } from "./file-type";

const bytes = (...values: number[]) => new Uint8Array(values);
const text = (value: string) => new TextEncoder().encode(value);

describe("sniffUpload", () => {
  it("knows pictures and PDFs by their first bytes", () => {
    expect(sniffUpload(bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0))).toBe("image/jpeg");
    expect(sniffUpload(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0))).toBe("image/png");
    expect(sniffUpload(text("RIFF\u0001\u0001\u0001\u0001WEBPVP8 "))).toBe("image/webp");
    expect(sniffUpload(text("GIF89a...."))).toBe("image/gif");
    expect(sniffUpload(text("%PDF-1.7\n"))).toBe("application/pdf");
  });

  it("takes plain text, Sinhala included", () => {
    expect(sniffUpload(text("Am  G\nසඳ එළිය\r\n"))).toBe("text/plain");
  });

  it("treats a web page as text, never as a page", () => {
    // Stored as text/plain, it is served as text/plain and cannot run.
    expect(sniffUpload(text("<html><script>alert(1)</script></html>"))).toBe("text/plain");
    expect(sniffUpload(text('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>'))).toBe("text/plain");
  });

  it("refuses binary files it does not know and empty files", () => {
    expect(sniffUpload(bytes(0x4d, 0x5a, 0x90, 0x00, 0x03))).toBeNull();
    expect(sniffUpload(bytes(0x50, 0x4b, 0x03, 0x04, 0x00, 0xff))).toBeNull();
    expect(sniffUpload(bytes())).toBeNull();
  });
});

describe("servedType", () => {
  it("shows known safe types in place", () => {
    expect(servedType("image/png")).toEqual({ contentType: "image/png", inline: true });
    expect(servedType("application/pdf").inline).toBe(true);
    expect(servedType("text/plain").contentType).toBe("text/plain; charset=utf-8");
  });

  it("only ever downloads pages, drawings with script and unknown types", () => {
    for (const type of ["text/html", "image/svg+xml", "application/xhtml+xml", "text/xml", "weird/type", ""]) {
      expect(servedType(type)).toEqual({ contentType: "application/octet-stream", inline: false });
    }
    expect(servedType("TEXT/HTML; charset=utf-8").inline).toBe(false);
  });
});

describe("safeUploadName", () => {
  it("strips path and control characters and caps the length", () => {
    expect(safeUploadName("../../etc/pass\nwd.png", "x")).toBe(".._.._etc_pass_wd.png");
    expect(safeUploadName("a".repeat(400), "x")).toHaveLength(150);
    expect(safeUploadName("   ", "upload.bin")).toBe("upload.bin");
  });
});
