const SINHALA_CHAR = /[\u0D80-\u0DFF]/g;

/** Unassigned Sinhala slots that broken PDF cmaps emit instead of real letters. */
const UNASSIGNED_SINHALA = /[\u0D80\u0D84\u0D97-\u0D99\u0DB2\u0DBC\u0DBE\u0DBF\u0DC7-\u0DC9\u0DCB-\u0DCE\u0DD5\u0DD7\u0DE0-\u0DE5\u0DF0\u0DF1\u0DF4-\u0DFF]/;

export function countSinhala(line: string): number {
  return (line.match(SINHALA_CHAR) ?? []).length;
}

/** A lyric row: mostly Sinhala letters rather than chords, bar lines or headers. */
export function isSinhalaLyricLine(line: string): boolean {
  const sinhala = countSinhala(line);
  if (sinhala < 6) return false;
  const nonSpace = line.replace(/\s/g, "").length;
  if (nonSpace === 0) return false;
  return sinhala / nonSpace >= 0.5;
}

/** Tesseract marks Sinhala joins with stray ZWNJ/ZWJ that break word matching. */
export function cleanOcrLyricLine(line: string): string {
  return normalizeSinhalaOcr(
    line.replace(/[\u200B-\u200D\uFEFF]/g, "").replace(/[ \t]+/g, " "),
  ).trimEnd();
}

/** Repair vowel signs Tesseract splits into two invalid codepoints. */
export function normalizeSinhalaOcr(text: string): string {
  return text
    .replace(/\u0DDC\u0DD9/g, "\u0DDD")
    .replace(/\u0DD9\u0DDC/g, "\u0DDD")
    .replace(/\u0DD9\u0DCA/g, "\u0DDA")
    .normalize("NFC");
}

export function hasBrokenCmapGlyphs(text: string): boolean {
  return UNASSIGNED_SINHALA.test(text);
}

/**
 * Chord columns index the lyric under them, so a replacement lyric of a
 * different length moves every chord. Scale the columns to match.
 */
export function rescaleChordColumns(
  chords: string,
  fromLength: number,
  toLength: number,
): string {
  if (fromLength <= 0 || toLength <= 0 || fromLength === toLength) return chords;

  const ratio = toLength / fromLength;
  let out = "";
  const token = /\S+/g;
  let match: RegExpExecArray | null;

  while ((match = token.exec(chords)) !== null) {
    const column = Math.round(match.index * ratio);
    if (column > out.length) out += " ".repeat(column - out.length);
    else if (out.length > 0) out += " ";
    out += match[0];
  }

  return out;
}

export type MergeResult = {
  text: string;
  replacedLines: number;
  lyricLines: number;
};

/**
 * Build one transcript from both PDF sources: the embedded text layer keeps the
 * exact chord rows and layout, while Tesseract supplies the Sinhala lyrics that
 * a broken ToUnicode map renders as wrong letters.
 */
export function mergePdfTextWithOcr(
  embeddedText: string,
  ocrText: string,
): MergeResult {
  const embeddedLines = embeddedText.split(/\r?\n/);
  const ocrLyrics = ocrText
    .split(/\r?\n/)
    .map(cleanOcrLyricLine)
    .filter((line) => isSinhalaLyricLine(line));

  let cursor = 0;
  let replaced = 0;
  let lyricLines = 0;

  const merged = embeddedLines.map((line) => line);

  for (let i = 0; i < merged.length; i++) {
    const line = merged[i]!;
    if (!isSinhalaLyricLine(line)) continue;
    lyricLines++;
    const replacement = ocrLyrics[cursor++];
    if (!replacement) continue;
    replaced++;

    const indent = line.match(/^\s*/)?.[0] ?? "";
    const before = line.trim();
    const after = replacement.trim();
    merged[i] = `${indent}${after}`;

    const chordLine = merged[i - 1];
    if (i > 0 && chordLine && chordLine.trim() && !isSinhalaLyricLine(chordLine)) {
      merged[i - 1] = rescaleChordColumns(chordLine, before.length, after.length);
    }
  }

  return {
    text: merged.join("\n"),
    replacedLines: replaced,
    lyricLines,
  };
}