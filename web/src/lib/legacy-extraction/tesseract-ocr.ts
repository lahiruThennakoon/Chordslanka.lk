import os from "node:os";
import path from "node:path";
import { optimizeImageBufferForTesseract } from "./optimize-vision-image";

/** Serverless filesystems are read-only apart from the temp dir. */
function getTesseractCachePath(): string {
  return path.join(os.tmpdir(), "tesseract-cache");
}

export function getTesseractLangs(): string {
  return process.env.TESSERACT_LANGS?.trim() || "sin";
}

/**
 * Sinhala OCR. Runs a single recognition pass: the chord rows come from the PDF
 * text layer, so adding English here only doubles the cold-start cost.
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