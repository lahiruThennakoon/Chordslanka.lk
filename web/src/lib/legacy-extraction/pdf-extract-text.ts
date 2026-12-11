import { getPdfMaxPages } from "./pdf-to-png";
import { extractPdfTextWithLayout } from "./pdf-text-layout";

/** Pull embedded text from vector PDFs (may be wrong if ToUnicode map is broken). */
export async function extractEmbeddedPdfText(pdfBuffer: Buffer): Promise<string | null> {
  const parts = await extractPdfTextWithLayout(pdfBuffer, getPdfMaxPages());
  const merged = parts
    .map((part) => part.replace(/\s+$/, ""))
    .filter((part) => part.trim().length > 0)
    .join("\n\n--- page ---\n\n");
  return merged.trim().length > 0 ? merged : null;
}