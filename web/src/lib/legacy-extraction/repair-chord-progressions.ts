import { isSinhalaLyricLine } from "./merge-pdf-text-with-ocr";

const SINHALA = /[\u0D80-\u0DFF]/;

/**
 * A standalone progression row such as "Cho :- [[G/-/Am/-/D/-/G/]]". Unlike a
 * chord row, nothing is written under it, so its columns carry no alignment
 * and it can be taken from a different recognition pass safely.
 */
export function isChordProgressionRow(line: string): boolean {
  if (isSinhalaLyricLine(line)) return false;
  return (line.match(/\//g) ?? []).length >= 3;
}

/** Sinhala in a progression row means the pass read the chords as letters. */
export function needsProgressionRepair(text: string): boolean {
  return text
    .split(/\r?\n/)
    .some((row) => isChordProgressionRow(row) && SINHALA.test(row));
}

export type ProgressionRepairResult = {
  text: string;
  repaired: number;
};

/**
 * Replace progression rows the Sinhala pass garbled with the same rows from an
 * English-only pass. Rows are paired by their order among progression rows
 * rather than by line number, because the two passes can disagree on blank
 * lines. A differing count means the pairing is unsafe, so nothing changes.
 */
export function repairChordProgressions(
  primary: string,
  latinPass: string,
): ProgressionRepairResult {
  const rows = primary.split(/\r?\n/);
  const primaryRows = rows
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => isChordProgressionRow(row));
  const latinRows = latinPass
    .split(/\r?\n/)
    .filter((row) => isChordProgressionRow(row) && !SINHALA.test(row));

  if (primaryRows.length === 0 || primaryRows.length !== latinRows.length) {
    return { text: primary, repaired: 0 };
  }

  let repaired = 0;
  for (let i = 0; i < primaryRows.length; i++) {
    const { row, index } = primaryRows[i]!;
    if (!SINHALA.test(row)) continue;
    rows[index] = latinRows[i]!.trimEnd();
    repaired++;
  }

  return { text: rows.join("\n"), repaired };
}
