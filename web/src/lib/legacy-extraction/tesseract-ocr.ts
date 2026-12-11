import os from "node:os";
import path from "node:path";
import { optimizeImageBufferForTesseract } from "./optimize-vision-image";
import {
  needsProgressionRepair,
  repairChordProgressions,
} from "./repair-chord-progressions";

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
async function recognizePass(prepared: Buffer, langs: string): Promise<string> {
  const { createWorker } = await import("tesseract.js");

  const worker = await createWorker(langs, 1, {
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

/**
 * `lyricsOnly` is for pages whose chords come from somewhere else (a PDF text
 * layer). English is left out there: with it loaded Tesseract reads whole
 * Sinhala words as Latin ("සිතින්" as "BBS"), and it is slower to start.
 */
export async function recognizeImageWithTesseract(
  buffer: Buffer,
  options: { lyricsOnly?: boolean } = {},
): Promise<string> {
  const prepared = await optimizeImageBufferForTesseract(buffer);
  if (options.lyricsOnly) return recognizePass(prepared, "sin");

  const primary = await recognizePass(prepared, getTesseractLangs());

  if (!needsProgressionRepair(primary)) return primary;

  try {
    const latin = await recognizePass(prepared, "eng");
    return repairChordProgressions(primary, latin).text;
  } catch (error) {
    // The repair is a bonus pass; a usable transcript already exists.
    console.warn("[tesseract] progression repair pass failed", error);
    return primary;
  }
}