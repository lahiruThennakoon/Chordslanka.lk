import path from "node:path";
import { optimizeImageBufferForTesseract } from "./optimize-vision-image";

import { scoreTranscriptQuality } from "./sanitize-ocr-text";

async function recognizeOnce(
  buffer: Buffer,
  lang: string,
): Promise<string> {
  const prepared = await optimizeImageBufferForTesseract(buffer);
  const { createWorker } = await import("tesseract.js");

  const cachePath = path.join(process.cwd(), ".cache", "tesseract");
  const worker = await createWorker(lang, 1, {
    logger: () => {},
    cachePath,
  });

  try {
    await worker.setParameters({
      preserve_interword_spaces: "1",
    });
    const {
      data: { text },
    } = await worker.recognize(prepared);
    return text.trim();
  } finally {
    await worker.terminate();
  }
}

/** Sinhala + English OCR; tries `sin` then `sin+eng` and keeps the better transcript. */
export async function recognizeImageWithTesseract(buffer: Buffer): Promise<string> {
  const sinOnly = await recognizeOnce(buffer, "sin").catch(() => "");
  const sinEng = await recognizeOnce(buffer, "sin+eng").catch(() => "");

  const candidates = [sinOnly, sinEng].filter(Boolean);
  if (candidates.length === 0) {
    throw new Error("Tesseract could not read the image");
  }

  let best = candidates[0]!;
  let bestScore = scoreTranscriptQuality(best);
  for (let i = 1; i < candidates.length; i++) {
    const next = candidates[i]!;
    const score = scoreTranscriptQuality(next);
    if (score > bestScore) {
      best = next;
      bestScore = score;
    }
  }
  return best;
}