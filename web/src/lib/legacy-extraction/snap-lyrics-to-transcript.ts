import type { SongContent } from "@/lib/song-content";

const SINHALA = /[\u0D80-\u0DFF]/;

export function listSinhalaTranscriptLines(transcript: string): string[] {
  return transcript
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => SINHALA.test(line));
}

/** Prefer verbatim lyric lines from OCR transcript over re-written JSON lyrics. */
export function snapLyricsToTranscript(
  transcript: string,
  content: SongContent,
): SongContent {
  const candidates = listSinhalaTranscriptLines(transcript);
  if (candidates.length === 0) return content;

  return {
    version: 1,
    lines: content.lines.map((line) => {
      if (!line.lyric || line.lyric === "—" || !SINHALA.test(line.lyric)) {
        return line;
      }
      const match = bestMatchingLine(line.lyric, candidates);
      return match ? { ...line, lyric: match } : line;
    }),
  };
}

function bestMatchingLine(lyric: string, candidates: string[]): string | null {
  let best: string | null = null;
  let bestScore = 0;
  for (const candidate of candidates) {
    const score = diceSimilarity(lyric, candidate);
    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  return bestScore >= 0.4 ? best : null;
}

function diceSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  const bgA = bigrams(a);
  const bgB = bigrams(b);
  if (bgA.size === 0 || bgB.size === 0) return 0;
  let overlap = 0;
  for (const token of bgA) {
    if (bgB.has(token)) overlap++;
  }
  return (2 * overlap) / (bgA.size + bgB.size);
}

function bigrams(text: string): Set<string> {
  const compact = text.replace(/\s+/g, "");
  const set = new Set<string>();
  for (let i = 0; i < compact.length - 1; i++) {
    set.add(compact.slice(i, i + 2));
  }
  return set;
}