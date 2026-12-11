import { getPdfMaxPages } from "./pdf-to-png";

/** Pull embedded text from vector PDFs (may be wrong if ToUnicode map is broken). */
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