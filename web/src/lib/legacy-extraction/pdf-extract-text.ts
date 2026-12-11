import { getPdfMaxPages } from "./pdf-to-png";
import { countSinhalaLetters } from "./ocr-engine";

/** Pull embedded text from vector PDFs (exact Sinhala — no OCR). */
export async function extractEmbeddedPdfText(pdfBuffer: Buffer): Promise<string | null> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(pdfBuffer));
  const pageCount = pdf.numPages ?? 0;
  if (pageCount === 0) return null;

  const maxPages = getPdfMaxPages();
  const pages = Array.from(
    { length: Math.min(pageCount, maxPages) },
    (_, index) => index + 1,
  );

  const { text } = await extractText(pdf, { mergePages: false, pages });
  const parts = Array.isArray(text) ? text : [text];
  const merged = parts.map((p) => p.trim()).filter(Boolean).join("\n\n--- page ---\n\n");
  const trimmed = merged.trim();
  if (!trimmed) return null;
  return trimmed;
}

const MIN_EMBEDDED_SINHALA = 12;

/** True when embedded PDF text is worth using instead of raster OCR. */
export function embeddedPdfTextIsUsable(text: string): boolean {
  return countSinhalaLetters(text) >= MIN_EMBEDDED_SINHALA && !hasBadOcrGlyphs(text);
}

export function hasBadOcrGlyphs(text: string): boolean {
  return /[\uFFFD\u25A1]/.test(text) || text.includes("�");
}