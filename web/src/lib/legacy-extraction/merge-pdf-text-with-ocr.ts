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

const SINHALA_ANY = /[඀-෿]/;
const SINHALA_LETTER = /[අ-ෆ]/;
/** ෙ ේ ෛ ො ෝ ෞ: the signs drawn with a kombuva in front of the consonant. */
const KOMBUVA_SIGN = /[ෙ-ෞ]/;
const AL_LAKUNA = "්";

type AlignStep =
  | { kind: "pair"; a: number; b: number }
  | { kind: "onlyA"; a: number }
  | { kind: "onlyB"; b: number };

/**
 * Cheapest edit path between two sequences. Ties go to pairing, so two
 * equally cheap readings never turn into a spurious insert plus delete.
 */
function align<T>(
  a: readonly T[],
  b: readonly T[],
  pairCost: (x: T, y: T) => number,
  gapCost: number,
): { steps: AlignStep[]; cost: number } {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const d: number[][] = Array.from({ length: rows }, () =>
    new Array<number>(cols).fill(0),
  );
  for (let i = 1; i < rows; i++) d[i]![0] = i * gapCost;
  for (let j = 1; j < cols; j++) d[0]![j] = j * gapCost;
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      d[i]![j] = Math.min(
        d[i - 1]![j - 1]! + pairCost(a[i - 1]!, b[j - 1]!),
        d[i - 1]![j]! + gapCost,
        d[i]![j - 1]! + gapCost,
      );
    }
  }

  const steps: AlignStep[] = [];
  const EPS = 1e-9;
  let i = a.length;
  let j = b.length;
  while (i > 0 || j > 0) {
    if (
      i > 0 &&
      j > 0 &&
      Math.abs(d[i]![j]! - (d[i - 1]![j - 1]! + pairCost(a[i - 1]!, b[j - 1]!))) < EPS
    ) {
      steps.push({ kind: "pair", a: i - 1, b: j - 1 });
      i--;
      j--;
    } else if (i > 0 && Math.abs(d[i]![j]! - (d[i - 1]![j]! + gapCost)) < EPS) {
      steps.push({ kind: "onlyA", a: i - 1 });
      i--;
    } else {
      steps.push({ kind: "onlyB", b: j - 1 });
      j--;
    }
  }
  steps.reverse();
  return { steps, cost: d[a.length]![b.length]! };
}

const charCost = (x: string, y: string) => (x === y ? 0 : 1);

/** 1 for identical strings, 0 for nothing in common. */
function similarity(a: string, b: string): number {
  const x = [...a];
  const y = [...b];
  const longest = Math.max(x.length, y.length);
  if (longest === 0) return 1;
  return 1 - align(x, y, charCost, 1).cost / longest;
}

function sinhalaOnly(line: string): string {
  return line.replace(/[^඀-෿]/g, "").normalize("NFC");
}

const LAYER_TRUST_THRESHOLD = 0.6;

/**
 * Whether the text layer is close enough to the page to be believed word by
 * word. A layer whose font maps most letters wrongly disagrees with the OCR
 * nearly everywhere; one that only garbles kombuva syllables stays close.
 */
export function textLayerAgreesWithOcr(
  embeddedLyrics: readonly string[],
  ocrLyrics: readonly string[],
): boolean {
  if (embeddedLyrics.length === 0) return false;
  if (embeddedLyrics.length !== ocrLyrics.length) return false;
  if (embeddedLyrics.some(hasBrokenCmapGlyphs)) return false;

  let sum = 0;
  for (let i = 0; i < embeddedLyrics.length; i++) {
    sum += similarity(sinhalaOnly(embeddedLyrics[i]!), sinhalaOnly(ocrLyrics[i]!));
  }
  return sum / embeddedLyrics.length >= LAYER_TRUST_THRESHOLD;
}

/**
 * Remove letters the OCR invented. The text layer holds one slot per glyph
 * even where it names the glyph wrongly, so an OCR letter with no slot to
 * pair with is noise ("ඇආඝාදරේ" over a five-glyph "ආදරේ").
 */
export function dropUnbackedLetters(ocrWord: string, layerWord: string): string {
  const o = [...ocrWord.normalize("NFD")];
  const e = [...layerWord.normalize("NFD")];
  const { steps } = align(o, e, charCost, 1);

  const kept: string[] = [];
  let lastKept = true;
  let letters = 0;
  let dropped = 0;

  for (const step of steps) {
    if (step.kind === "onlyB") continue;
    const ch = o[step.a]!;
    const isLetter = SINHALA_LETTER.test(ch);
    if (isLetter) letters++;

    if (step.kind === "pair") {
      kept.push(ch);
      lastKept = true;
      continue;
    }

    // The second half of a conjunct shares one glyph with the first. An
    // al-lakuna after a vowel sign is the tail of a decomposed ේ or ෝ instead.
    const inConjunct =
      step.a > 1 &&
      o[step.a - 1] === AL_LAKUNA &&
      SINHALA_LETTER.test(o[step.a - 2]!);
    const keep: boolean = isLetter ? inConjunct : lastKept;
    if (keep) kept.push(ch);
    else if (isLetter) dropped++;
    lastKept = keep;
  }

  // Losing most of a word means the alignment went wrong, not the OCR.
  if (letters === 0 || dropped / letters > 0.5) return ocrWord;
  return kept.join("").normalize("NFC");
}

function pickWord(layerWord: string, ocrWord: string | undefined): string {
  if (!ocrWord) return layerWord;
  if (!SINHALA_ANY.test(layerWord)) return layerWord;
  // Latin where the page has Sinhala is the OCR guessing ("eed", "$53").
  if (!SINHALA_ANY.test(ocrWord)) return layerWord;

  // Broken fonts only misname the glyphs of kombuva syllables, so a word
  // without one on either side is exact in the layer.
  const garbled = KOMBUVA_SIGN.test(layerWord) || KOMBUVA_SIGN.test(ocrWord);
  if (!garbled) return layerWord;
  return dropUnbackedLetters(ocrWord, layerWord);
}

/**
 * Build a lyric from both readings of one line: the layer's words where they
 * can be trusted and the OCR's where the layer is garbled. The layer's own
 * spacing is kept so the chord row above still lines up.
 */
export function reconcileLyricLine(layerLine: string, ocrLine: string): string {
  const parts = layerLine.match(/\S+|\s+/g) ?? [];
  const layerWords = parts.filter((part) => /\S/.test(part));
  const ocrWords = ocrLine.trim().split(/\s+/).filter(Boolean);

  const { steps } = align(
    layerWords,
    ocrWords,
    (x, y) => 1 - similarity(x, y),
    0.7,
  );
  const ocrFor = new Map<number, string>();
  for (const step of steps) {
    if (step.kind === "pair") ocrFor.set(step.a, ocrWords[step.b]!);
  }

  let wordIndex = 0;
  return parts
    .map((part) => {
      if (!/\S/.test(part)) return part;
      const index = wordIndex++;
      return pickWord(part, ocrFor.get(index));
    })
    .join("");
}

export type MergeResult = {
  text: string;
  replacedLines: number;
  lyricLines: number;
  /** True when lyrics were rebuilt word by word instead of taken from OCR whole. */
  reconciled: boolean;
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
  const reconcile = textLayerAgreesWithOcr(
    embeddedLines.filter((line) => isSinhalaLyricLine(line)),
    ocrLyrics,
  );

  for (let i = 0; i < merged.length; i++) {
    const line = merged[i]!;
    if (!isSinhalaLyricLine(line)) continue;
    lyricLines++;
    const replacement = ocrLyrics[cursor++];
    if (!replacement) continue;
    replaced++;

    const indent = line.match(/^\s*/)?.[0] ?? "";
    const before = line.trim();
    const after = reconcile
      ? reconcileLyricLine(before, replacement)
      : replacement.trim();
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
    reconciled: reconcile,
  };
}