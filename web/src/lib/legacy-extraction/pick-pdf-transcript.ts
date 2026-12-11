import { parseMonospaceChordSheet, scoreTranscriptParse } from "./parse-monospace-chord-sheet";
import { normalizeExtractedContent } from "./parse-extraction-response";
import type { TranscribeImageResult } from "./ocr-engine";
import { countSinhalaLetters } from "./ocr-engine";
import {
  sanitizeOcrTranscript,
  scoreTranscriptQuality,
} from "./sanitize-ocr-text";

export type PickedPdfTranscript = {
  text: string;
  meta: string;
};

/** Marks common broken PDF ToUnicode output (valid Sinhala codepoints, wrong glyphs). */
export function suspicionPenalty(text: string): number {
  let penalty = 0;
  penalty += (text.match(/\u0DF4/g) ?? []).length * 8;
  penalty += (text.match(/[\uE000-\uF8FF]/g) ?? []).length * 12;
  penalty += (text.match(/[\uFFFD\u25A1]/g) ?? []).length * 15;
  return penalty;
}

function sinhalaLyricLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /[\u0D80-\u0DFF]/.test(line));
}

function sinhalaSkeleton(line: string): string {
  return line.replace(/[^\u0D80-\u0DFF]/g, "").normalize("NFC");
}

/** Per-line character overlap; low score means embedded cmap disagrees with raster OCR. */
export function sinhalaTranscriptAgreement(a: string, b: string): number {
  const linesA = sinhalaLyricLines(a).map(sinhalaSkeleton);
  const linesB = sinhalaLyricLines(b).map(sinhalaSkeleton);
  if (linesA.length === 0 || linesB.length === 0) return 0;

  const pairs = Math.min(linesA.length, linesB.length);
  let sum = 0;
  for (let i = 0; i < pairs; i++) {
    const left = linesA[i]!;
    const right = linesB[i]!;
    if (left === right) {
      sum += 1;
      continue;
    }
    const maxLen = Math.max(left.length, right.length);
    if (maxLen === 0) continue;
    const minLen = Math.min(left.length, right.length);
    let same = 0;
    for (let j = 0; j < minLen; j++) {
      if (left[j] === right[j]) same++;
    }
    sum += same / maxLen;
  }
  return sum / pairs;
}

function scoreCandidate(text: string, meta: string): number {
  const cleaned = sanitizeOcrTranscript(text);
  if (!cleaned.trim()) return Number.NEGATIVE_INFINITY;

  let score = scoreTranscriptQuality(cleaned);
  score -= suspicionPenalty(cleaned);

  const parsed = normalizeExtractedContent(
    parseMonospaceChordSheet(cleaned),
  );
  score += scoreTranscriptParse(cleaned, parsed) * 60;

  if (meta.startsWith("raster:") || meta.startsWith("pdf-text")) {
    // tie-breaker handled elsewhere
  }
  return score;
}

const LOW_AGREEMENT = 0.62;

/** Choose embedded PDF text vs raster OCR (many Sinhala PDFs have broken ToUnicode maps). */
export function pickPdfTranscript(
  embedded: string | null,
  raster: TranscribeImageResult,
): PickedPdfTranscript {
  const rasterMeta = `raster:${raster.engine}(${raster.sinhalaLetters})`;
  const rasterText = sanitizeOcrTranscript(raster.text);

  const candidates: { text: string; meta: string; score: number }[] = [
    {
      text: rasterText,
      meta: rasterMeta,
      score: scoreCandidate(rasterText, rasterMeta),
    },
  ];

  if (embedded?.trim()) {
    const embText = sanitizeOcrTranscript(embedded);
    const embMeta = `pdf-text(${countSinhalaLetters(embText)})`;
    let embScore = scoreCandidate(embText, embMeta);
    const agree = sinhalaTranscriptAgreement(embText, rasterText);
    if (agree < LOW_AGREEMENT) {
      embScore -= 120;
    }
    candidates.push({ text: embText, meta: embMeta, score: embScore });
  }

  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0]!;
  const note =
    embedded && candidates.length > 1
      ? `picked ${best.meta} (agreement ${sinhalaTranscriptAgreement(sanitizeOcrTranscript(embedded), rasterText).toFixed(2)})`
      : best.meta;
  return { text: best.text, meta: note };
}