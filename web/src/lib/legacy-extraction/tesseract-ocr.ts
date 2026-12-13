import { existsSync, mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Worker as TesseractWorker } from "tesseract.js";
import { currentProgress } from "./extraction-progress";
import { optimizeImageBufferForTesseract } from "./optimize-vision-image";
import {
  needsProgressionRepair,
  repairChordProgressions,
} from "./repair-chord-progressions";

export function getTesseractLangs(): string {
  return process.env.TESSERACT_LANGS?.trim() || "sin+eng";
}

/** Language models shipped with the app, so OCR never waits on a download. */
function getBundledLangDir(): string {
  return path.join(process.cwd(), "tessdata");
}

/**
 * Where the worker reads its language models. The shipped copies are used
 * whenever they cover the request; anything else falls back to the CDN, with a
 * cache directory that exists (Tesseract does not create it, and without one
 * every run downloads the models again).
 */
function getLangSource(langs: string): Record<string, string> {
  const dir = getBundledLangDir();
  const bundled = langs
    .split("+")
    .every((lang) => existsSync(path.join(dir, `${lang}.traineddata.gz`)));
  if (bundled) return { langPath: dir, cacheMethod: "none" };

  // Serverless filesystems are read-only apart from the temp dir.
  const cachePath = path.join(os.tmpdir(), "tesseract-cache");
  mkdirSync(cachePath, { recursive: true });
  return { cachePath };
}

const WORKER_START_TIMEOUT_MS = 60_000;

type RunningWorker = {
  worker: TesseractWorker;
  /** Rejects when the worker dies or reports an error; never resolves. */
  failed: Promise<never>;
  stop: () => Promise<void>;
};

/**
 * Start a Tesseract worker that cannot fail silently. On its own the library
 * leaves the caller waiting forever when a language model fails to load or
 * the worker thread dies, which reaches the user as a bare timeout minutes
 * later. Every such failure is turned into a rejection here.
 */
async function startWorker(langs: string): Promise<RunningWorker> {
  const { createWorker } = await import("tesseract.js");
  const progress = currentProgress();
  progress?.mark(`starting tesseract (${langs})`);

  let fail: (error: Error) => void = () => {};
  const failed = new Promise<never>((_, reject) => {
    fail = reject;
  });
  // Nothing may be awaiting it yet; that must not count as unhandled.
  failed.catch(() => {});

  let abandoned = false;
  const starting = createWorker(langs, 1, {
    logger: (message) => {
      progress?.note(`${message.status} ${Math.round(message.progress * 100)}%`);
    },
    errorHandler: (error) => fail(new Error(`Tesseract failed: ${String(error)}`)),
    ...getLangSource(langs),
  });
  // A worker that turns up after the caller gave up must not be left running.
  starting.then(
    (late) => {
      if (abandoned) void late.terminate();
    },
    () => {},
  );

  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooSlow = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () =>
        reject(
          new Error(
            `Tesseract did not start within ${WORKER_START_TIMEOUT_MS / 1000}s`,
          ),
        ),
      WORKER_START_TIMEOUT_MS,
    );
  });

  let worker: TesseractWorker;
  try {
    worker = await Promise.race([starting, failed, tooSlow]);
  } catch (error) {
    abandoned = true;
    throw error;
  } finally {
    if (timer) clearTimeout(timer);
  }

  let stopping = false;
  // In Node the handle is a worker thread, which reports a crash as an event.
  const thread = (worker as unknown as { worker?: NodeJS.EventEmitter }).worker;
  thread?.on?.("error", (error: unknown) =>
    fail(new Error(`Tesseract worker crashed: ${String(error)}`)),
  );
  thread?.on?.("exit", (code: number) => {
    if (!stopping) fail(new Error(`Tesseract worker exited early (code ${code})`));
  });

  return {
    worker,
    failed,
    stop: async () => {
      stopping = true;
      await worker.terminate();
    },
  };
}

/**
 * Sinhala OCR. Scanned sheets have no text layer to take the chords from, and
 * a Sinhala-only pass reads "Am D" as Sinhala letters, so English is loaded
 * too. It must stay a single pass: chord columns are only comparable to the
 * lyric below them when both rows come off the same recognition grid.
 */
async function recognizePass(prepared: Buffer, langs: string): Promise<string> {
  const running = await startWorker(langs);
  const progress = currentProgress();

  try {
    await Promise.race([
      running.worker.setParameters({ preserve_interword_spaces: "1" }),
      running.failed,
    ]);
    progress?.mark(`reading page with tesseract (${langs})`);
    const {
      data: { text },
    } = await Promise.race([running.worker.recognize(prepared), running.failed]);
    const trimmed = text.trim();
    if (!trimmed) {
      throw new Error("Tesseract returned empty text");
    }
    return trimmed;
  } finally {
    await running.stop().catch(() => {});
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
  currentProgress()?.mark("preparing image for ocr");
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
