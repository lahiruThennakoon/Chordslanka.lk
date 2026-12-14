/**
 * What an uploaded file really is, read from its first bytes. The type a
 * browser sends with an upload is whatever the sender likes, so it is never
 * believed: a page of script labelled as a picture would otherwise be handed
 * back to an admin as a web page.
 */
export type UploadKind = "image/jpeg" | "image/png" | "image/webp" | "image/gif" | "application/pdf" | "text/plain";

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  signature.every((byte, index) => bytes[offset + index] === byte);

const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0));

/** Text is accepted only if it is valid UTF-8 with no control bytes a text file would not have. */
function isPlainText(bytes: Uint8Array): boolean {
  for (const byte of bytes) {
    if (byte < 0x20 && byte !== 0x09 && byte !== 0x0a && byte !== 0x0d && byte !== 0x0c) return false;
  }
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return true;
  } catch {
    return false;
  }
}

/** The kind of file, or null for anything the site does not take. */
export function sniffUpload(bytes: Uint8Array): UploadKind | null {
  if (bytes.length === 0) return null;
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(bytes, ascii("RIFF")) && startsWith(bytes, ascii("WEBP"), 8)) return "image/webp";
  if (startsWith(bytes, ascii("GIF87a")) || startsWith(bytes, ascii("GIF89a"))) return "image/gif";
  if (startsWith(bytes, ascii("%PDF-"))) return "application/pdf";
  return isPlainText(bytes) ? "text/plain" : null;
}

/** How a stored file may be sent back: the type to declare, and whether a browser may show it in place. */
export function servedType(storedType: string): { contentType: string; inline: boolean } {
  switch (storedType.toLowerCase().split(";")[0].trim()) {
    case "image/jpeg":
    case "image/jpg":
      return { contentType: "image/jpeg", inline: true };
    case "image/png":
      return { contentType: "image/png", inline: true };
    case "image/webp":
      return { contentType: "image/webp", inline: true };
    case "image/gif":
      return { contentType: "image/gif", inline: true };
    case "application/pdf":
      return { contentType: "application/pdf", inline: true };
    case "text/plain":
      return { contentType: "text/plain; charset=utf-8", inline: true };
    default:
      // HTML, SVG and anything unknown is only ever downloaded, never shown.
      return { contentType: "application/octet-stream", inline: false };
  }
}

/** A file name short and plain enough to store and to put in a header. */
export function safeUploadName(name: string, fallback: string): string {
  const cleaned = name.replace(/[\u0000-\u001f\u007f/\\]/g, "_").trim().slice(0, 150);
  return cleaned || fallback;
}
