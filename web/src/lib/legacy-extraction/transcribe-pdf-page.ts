import { optimizeImageBufferForVision } from "./optimize-vision-image";
import {
  transcribeChordSheetImage,
  type TranscribeImageResult,
} from "./ocr-engine";
import { buildMonospaceTranscriptionPrompt } from "./extraction-prompt";
import type { LegacyFileContext } from "./stub-extractor";

export type PdfRasterOcrMode = "tesseract" | "openai" | "auto" | "hybrid";

/**
 * "hybrid" is for scans: a vision model lays out the page and reads the
 * chords, Tesseract reads the Sinhala, because the model invents lyrics.
 */
export function resolvePdfRasterOcrMode(): PdfRasterOcrMode {
  const raw = process.env.PDF_RASTER_OCR_ENGINE?.trim().toLowerCase();
  if (raw === "openai" || raw === "auto" || raw === "tesseract" || raw === "hybrid") {
    return raw;
  }
  return "tesseract";
}

/** OCR a single rasterized PDF page (Tesseract-only by default for Sinhala). */
export async function transcribePdfRasterPage(options: {
  apiKey: string | undefined;
  pagePng: Buffer;
  context: LegacyFileContext;
  pageHint?: string;
  /** The page's text layer already supplies the chords. */
  lyricsOnly?: boolean;
  /** Use this engine instead of the configured one. */
  engine?: "tesseract" | "openai";
  callOpenAiVision: (input: {
    apiKey: string;
    fileBuffer: Buffer;
    mimeType: string;
    system: string;
    userPrompt: string;
    jsonMode: boolean;
  }) => Promise<string>;
}): Promise<TranscribeImageResult> {
  const { apiKey, pagePng, context, pageHint, callOpenAiVision } = options;
  const visionImage = await optimizeImageBufferForVision(pagePng, "image/png");
  const configured = resolvePdfRasterOcrMode();
  const rasterMode =
    options.engine ?? (configured === "hybrid" ? "tesseract" : configured);

  return transcribeChordSheetImage({
    tesseractBuffer: pagePng,
    openAiBuffer: visionImage.buffer,
    mimeType: visionImage.mimeType,
    engineOverride: rasterMode,
    lyricsOnly: options.lyricsOnly,
    openAiTranscribe: async (buffer, mime) => {
      if (!apiKey) throw new Error("OPENAI_API_KEY not set");
      return callOpenAiVision({
        apiKey,
        fileBuffer: buffer,
        mimeType: mime,
        system:
          "You transcribe printed Sinhala chord sheets to plain text exactly as seen. Never invent lyrics.",
        userPrompt: buildMonospaceTranscriptionPrompt({
          title: context.title,
          artist: context.artistName,
          pageHint,
        }),
        jsonMode: false,
      });
    },
  });
}