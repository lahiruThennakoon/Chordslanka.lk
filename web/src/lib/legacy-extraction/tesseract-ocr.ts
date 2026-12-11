import os from "node:os";
import path from "node:path";
import { optimizeImageBufferForTesseract } from "./optimize-vision-image";

/** Serverless filesystems are read-only apart from the temp dir. */
function getTesseractCachePath(): string {
  return path.join(os.tmpdir(), "tesseract-cache");
}

export function getTesseractLangs(): string {
  return process.env.TESSERACT_LANGS?.trim() || "sin+eng";
}

/**
 * Sinhala OCR. Scanned sheets have no text layer to take the chords from, and
 * a Sinhala-only pass reads "Am D" as Sinhala letters, so English is loaded
 * too. It must stay a single pass: chord columns are only comparable to the
 * lyric below them when both rows come off the same recognition grid.
 */
export async function recognizeImageWithTesseract(buffer: Buffer): Promise<string> {
  const prepared = await optimizeImageBufferForTesseract(buffer);
  const { createWorker } = await import("tesseract.js");

  const worker = await createWorker(getTesseractLangs(), 1, {
    logger: () => {},
    cachePath: getTesseractCachePath(),
  });

  try {
    await worker.setParameters({
      preserve_interword_spaces: "1",
    });
    const {
      data: { text },
    } = await worker.recognize(prepared);
    const trimmed = text.trim();
    if (!trimmed) {
      throw new Error("Tesseract returned empty text");
    }
    return trimmed;
  } finally {
    await worker.terminate();
  }
}