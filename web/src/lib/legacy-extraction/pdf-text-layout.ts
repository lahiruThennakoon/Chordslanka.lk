type TextItem = {
  str: string;
  x: number;
  y: number;
  width: number;
  fontSize: number;
};

/** Items on the same printed row; PDF y coordinates drift slightly within a line. */
const ROW_TOLERANCE = 2.5;

function medianCharWidth(items: TextItem[]): number {
  const widths = items
    .filter((item) => item.str.trim().length > 0 && item.width > 0)
    .map((item) => item.width / item.str.length)
    .sort((a, b) => a - b);
  if (widths.length === 0) return 0;
  return widths[Math.floor(widths.length / 2)]!;
}

function groupIntoRows(items: TextItem[]): TextItem[][] {
  const usable = items.filter((item) => item.str.length > 0);
  const sorted = [...usable].sort((a, b) => b.y - a.y || a.x - b.x);

  const rows: TextItem[][] = [];
  let current: TextItem[] = [];
  let currentY: number | null = null;

  for (const item of sorted) {
    if (currentY === null || Math.abs(item.y - currentY) <= ROW_TOLERANCE) {
      current.push(item);
      currentY = currentY ?? item.y;
      continue;
    }
    rows.push(current);
    current = [item];
    currentY = item.y;
  }
  if (current.length > 0) rows.push(current);

  return rows.map((row) => [...row].sort((a, b) => a.x - b.x));
}

function renderRow(row: TextItem[], originX: number, fallbackWidth: number): string {
  const charWidth = medianCharWidth(row) || fallbackWidth;
  if (charWidth <= 0) return row.map((item) => item.str).join("");

  let out = "";
  for (const item of row) {
    const text = item.str;
    if (!text.trim()) continue;
    const column = Math.max(0, Math.round((item.x - originX) / charWidth));
    if (column > out.length) {
      out += " ".repeat(column - out.length);
    } else if (out.length > 0 && !out.endsWith(" ")) {
      out += " ";
    }
    out += text;
  }
  return out.trimEnd();
}

type CharPositions = { text: string; xs: number[] };

/**
 * The text of a row with the x position of every character.
 *
 * A run only reports its total width, so characters within it are spaced
 * evenly. That is close enough to find which syllable a chord sits over.
 */
function rowCharPositions(row: TextItem[]): CharPositions {
  let text = "";
  const xs: number[] = [];
  let previousEnd: number | null = null;

  for (const item of row) {
    if (item.str.length === 0) continue;
    const advance = item.width / item.str.length;
    if (previousEnd !== null && item.x - previousEnd > advance * 0.4) {
      text += " ";
      xs.push(previousEnd);
    }
    for (let i = 0; i < item.str.length; i++) {
      text += item.str[i];
      xs.push(item.x + i * advance);
    }
    previousEnd = item.x + item.width;
  }

  return { text, xs };
}

/**
 * Place each chord at the index of the lyric character under it.
 *
 * Columns measured against the chord font do not survive: Sinhala glyphs are
 * wider, so the same x lands at a lower character index in the lyric. Only an
 * index into the lyric itself keeps a chord over the right syllable.
 */
function renderChordRowOverLyric(
  chordRow: TextItem[],
  lyric: CharPositions,
): string {
  let out = "";

  for (const item of chordRow) {
    const chord = item.str.trim();
    if (!chord) continue;

    let index = 0;
    while (index < lyric.xs.length && lyric.xs[index]! < item.x) index++;

    if (index > out.length) out += " ".repeat(index - out.length);
    else if (out.length > 0 && !out.endsWith(" ")) out += " ";
    out += chord;
  }

  return out.trimEnd();
}

function countLeadingSpaces(line: string): number {
  return line.length - line.trimStart().length;
}

const SINHALA = /[\u0D80-\u0DFF]/;

/**
 * Chord rows carry meaning in their horizontal offset, but the parser trims the
 * lyric beneath them. Shift each pair left together so the offset survives.
 */
function dedentChordLyricPairs(lines: string[]): string[] {
  const out = [...lines];
  for (let i = 0; i < out.length - 1; i++) {
    const chordLine = out[i]!;
    const lyricLine = out[i + 1]!;
    if (!chordLine.trim() || SINHALA.test(chordLine)) continue;
    if (!SINHALA.test(lyricLine)) continue;

    const shift = Math.min(
      countLeadingSpaces(chordLine),
      countLeadingSpaces(lyricLine),
    );
    if (shift === 0) continue;
    out[i] = chordLine.slice(shift);
    out[i + 1] = lyricLine.slice(shift);
  }
  return out;
}

/**
 * Rebuild each PDF page as monospace text that preserves horizontal position.
 * pdf.js joins text runs with single spaces, which destroys chord alignment.
 */
export async function extractPdfTextWithLayout(
  pdfBuffer: Buffer,
  maxPages: number,
): Promise<string[]> {
  const { extractTextItems, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(pdfBuffer));
  const pageCount = pdf.numPages ?? 0;
  if (pageCount === 0) return [];

  const pages = Array.from(
    { length: Math.min(pageCount, maxPages) },
    (_, index) => index + 1,
  );
  const { items } = await extractTextItems(pdf, { pages });

  return items.map((pageItems) => {
    const rows = groupIntoRows(pageItems as TextItem[]);
    if (rows.length === 0) return "";

    const originX = Math.min(
      ...rows.flatMap((row) =>
        row.filter((item) => item.str.trim()).map((item) => item.x),
      ),
    );
    const fallbackWidth = medianCharWidth(pageItems as TextItem[]);
    const positions = rows.map(rowCharPositions);

    const lines = rows.map((row, i) => {
      const self = positions[i]!;
      // A lyric row anchors the chords above it, so it starts at column 0.
      if (SINHALA.test(self.text)) return self.text.trimEnd();

      const below = positions[i + 1];
      if (below && SINHALA.test(below.text) && self.text.trim()) {
        return renderChordRowOverLyric(row, below);
      }
      return renderRow(row, originX, fallbackWidth);
    });

    return dedentChordLyricPairs(lines).join("\n").trimEnd();
  });
}

export const __testing = {
  renderRow,
  dedentChordLyricPairs,
  rowCharPositions,
  renderChordRowOverLyric,
};