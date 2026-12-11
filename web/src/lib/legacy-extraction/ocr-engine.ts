import { sanitizeOcrTranscript, scoreTranscriptQuality } from "./sanitize-ocr-text";
import { recognizeImageWithTesseract as recognizeWithTesseract } from "./tesseract-ocr";

export type OcrEngineMode = "openai" | "tesseract" | "auto";

export function getOcrEngineMode(): OcrEngineMode {
  const raw = process.env.EXTRACTION_OCR_ENGINE?.trim().toLowerCase();
  if (raw === "openai" || raw === "tesseract") return raw;
  return "auto";
}

export function countSinhalaLetters(text: string): number {
  return (text.match(/[\u0D80-\u0DFF]/g) ?? []).length;
}

export type TranscribeImageResult = {
  text: string;
  engine: "openai" | "tesseract";
  sinhalaLetters: number;
};

export async function transcribeChordSheetImage(options: {
  /** Full-resolution raster (best for Tesseract). */
  tesseractBuffer: Buffer;
  /** Optionally enhanced/smaller image for OpenAI vision. */
  openAiBuffer: Buffer;
  mimeType: string;
  openAiTranscribe: (buffer: Buffer, mime: string) => Promise<string>;
  /** When set, overrides EXTRACTION_OCR_ENGINE for this call only. */
  engineOverride?: OcrEngineMode;
  /** Only the Sinhala lyrics are needed; the chords come from elsewhere. */
  lyricsOnly?: boolean;
}): Promise<TranscribeImageResult> {
  const { tesseractBuffer, openAiBuffer, mimeType, openAiTranscribe, engineOverride } =
    options;
  const mode = engineOverride ?? getOcrEngineMode();
  const recognizeImageWithTesseract = (buffer: Buffer) =>
    recognizeWithTesseract(buffer, { lyricsOnly: options.lyricsOnly });

  if (mode === "openai") {
    const raw = await openAiTranscribe(openAiBuffer, mimeType);
    const text = sanitizeOcrTranscript(raw);
    return { text, engine: "openai", sinhalaLetters: countSinhalaLetters(text) };
  }

  if (mode === "tesseract") {
    const raw = await recognizeImageWithTesseract(tesseractBuffer);
    const text = sanitizeOcrTranscript(raw);
    return {
      text,
      engine: "tesseract",
      sinhalaLetters: countSinhalaLetters(text),
    };
  }

  const [tessSettled, openaiSettled] = await Promise.allSettled([
    recognizeImageWithTesseract(tesseractBuffer),
    openAiTranscribe(openAiBuffer, mimeType),
  ]);

  const tessText =
    tessSettled.status === "fulfilled" ? tessSettled.value.trim() : "";
  const openaiText =
    openaiSettled.status === "fulfilled" ? openaiSettled.value.trim() : "";

  const tessClean = sanitizeOcrTranscript(tessText);
  const openaiClean = sanitizeOcrTranscript(openaiText);
  const tessQ = scoreTranscriptQuality(tessClean);
  const openaiQ = scoreTranscriptQuality(openaiClean);

  if (tessClean && tessQ >= openaiQ) {
    return {
      text: tessClean,
      engine: "tesseract",
      sinhalaLetters: countSinhalaLetters(tessClean),
    };
  }
  if (openaiClean) {
    return {
      text: openaiClean,
      engine: "openai",
      sinhalaLetters: countSinhalaLetters(openaiClean),
    };
  }
  if (tessClean) {
    return {
      text: tessClean,
      engine: "tesseract",
      sinhalaLetters: countSinhalaLetters(tessClean),
    };
  }

  const reasons = [
    tessSettled.status === "rejected" ? String(tessSettled.reason) : null,
    openaiSettled.status === "rejected" ? String(openaiSettled.reason) : null,
  ].filter(Boolean);
  throw new Error(
    reasons.length > 0
      ? `OCR failed: ${reasons.join("; ").slice(0, 300)}`
      : "OCR returned empty text",
  );
}