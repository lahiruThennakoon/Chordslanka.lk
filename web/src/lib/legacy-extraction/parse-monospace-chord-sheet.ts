import { hasBarMarker, isChordRow } from "@/lib/chord-token";
import { isDividerLine, type SongContent, type SongLine } from "@/lib/song-content";

const SINHALA = /[\u0D80-\u0DFF]/;

const NOISE_LINE =
  /^(here(?:'s| is)|below is|transcription|the chord sheet|output:)/i;

export function stripTranscriptFences(text: string): string {
  // Keep the first row's indent: it positions that row's chords.
  let t = text.replace(/^(?:[ \t]*\r?\n)+/, "").trimEnd();
  const fenced = t.match(/```(?:text)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) t = fenced[1].trimEnd();
  else if (t.startsWith("```")) {
    t = t.replace(/^```\w*\n?/, "").replace(/\n?```\s*$/, "");
  }

  const lines = t.split(/\r?\n/).filter((line) => {
    const trimmed = line.trim();
    if (!trimmed) return true;
    if (NOISE_LINE.test(trimmed)) return false;
    return true;
  });
  return lines.join("\n").trimEnd();
}

export function pickBestStructuredContent(
  transcript: string,
  candidates: SongContent[],
): SongContent {
  let best = candidates[0]!;
  let bestScore = scoreTranscriptParse(transcript, best);
  for (let i = 1; i < candidates.length; i++) {
    const candidate = candidates[i]!;
    if (candidate.lines.length === 0) continue;
    const score = scoreTranscriptParse(transcript, candidate);
    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  return best;
}

export function isSectionHeaderLine(line: string): boolean {
  const t = line.trim();
  if (!t || SINHALA.test(t)) return false;
  if (/^(INTRO|INTER|VERSE|CHORUS|OUTRO)\b/i.test(t)) return true;
  // "G D C D G BAR" is all capitals too, but it is a progression.
  if (isChordRow(t)) return false;
  if (/^[A-Z0-9][A-Z0-9 &/]+$/i.test(t) && t.length <= 48 && !t.includes("|")) {
    return /[A-Z]{2,}/.test(t);
  }
  return false;
}

export function isBarOrChordLine(line: string): boolean {
  if (SINHALA.test(line)) return false;
  const t = line.trim();
  if (!t) return false;
  if (isSectionHeaderLine(t)) return false;
  if (t.includes("|")) return true;
  return isChordRow(t);
}

export function isLyricLine(line: string): boolean {
  return SINHALA.test(line);
}

export function parseMonospaceChordSheet(
  raw: string,
  options: {
    /**
     * A person typed this, so any row under a chord row is its lyric, Sinhala
     * or not. OCR text keeps the stricter rule: its stray rows are noise.
     */
    typed?: boolean;
  } = {},
): SongContent {
  const text = stripTranscriptFences(raw);
  const physicalLines = text.split(/\r?\n/);

  const result: SongLine[] = [];
  let pendingChords: string | undefined;

  const flushChordOnly = () => {
    if (pendingChords !== undefined) {
      result.push({ chords: pendingChords.trimEnd() || pendingChords, lyric: "—" });
      pendingChords = undefined;
    }
  };

  for (const line of physicalLines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushChordOnly();
      continue;
    }
    if (isSectionHeaderLine(trimmed)) {
      flushChordOnly();
      result.push({ lyric: trimmed });
      continue;
    }
    if (isBarOrChordLine(line)) {
      flushChordOnly();
      pendingChords = line.replace(/\s+$/, "");
      // A row marked BAR is a progression: it never sits over a lyric.
      if (hasBarMarker(line)) flushChordOnly();
      continue;
    }
    if (isLyricLine(line) || (options.typed && pendingChords !== undefined && !isDividerLine(trimmed))) {
      result.push({
        chords: pendingChords?.trimEnd() || pendingChords,
        lyric: trimmed,
      });
      pendingChords = undefined;
      continue;
    }
    flushChordOnly();
    result.push({ lyric: trimmed });
  }
  flushChordOnly();

  return { version: 1, lines: result };
}

export function scoreTranscriptParse(
  raw: string,
  parsed: SongContent,
): number {
  const rawSinhala = countSinhalaLetters(raw);
  const parsedSinhala = parsed.lines.reduce(
    (n, line) => n + countSinhalaLetters(line.lyric),
    0,
  );
  if (rawSinhala === 0) return parsed.lines.length > 0 ? 1 : 0;
  const ratio = parsedSinhala / rawSinhala;
  const lyricRows = parsed.lines.filter((l) => isLyricLine(l.lyric)).length;
  return ratio * 0.7 + Math.min(lyricRows / 4, 1) * 0.3;
}

function countSinhalaLetters(text: string): number {
  const m = text.match(/[\u0D80-\u0DFF]/g);
  return m?.length ?? 0;
}