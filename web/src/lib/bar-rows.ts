import { hasBarMarker, stripBarMarker } from "@/lib/chord-token";

/** A row longer than this is broken into lines of BARS_PER_LINE. */
export const MAX_BARS_ON_ONE_LINE = 6;
/** Four reads at a glance and fits a phone. */
export const BARS_PER_LINE = 4;

/**
 * Split a progression row into its bars. "|Am | - | C | - |",
 * "G / Em / G / Em" and "G D C D G BAR" all qualify; a plain chord row is not
 * a progression and gives null.
 */
export function splitBars(row: string): string[] | null {
  const marked = hasBarMarker(row);
  const text = stripBarMarker(row);

  const separator = text.includes("|")
    ? /\|+/
    : /\s+\/(?:\s+|$)/.test(text)
      ? /\s+\/(?:\s+|$)/
      : marked
        ? /\s+/
        : null;
  if (!separator) return null;

  const bars = text
    .trim()
    .split(separator)
    .map((bar) => bar.trim().replace(/\s+/g, " "));
  // The row's own opening and closing bar lines leave empty ends behind.
  if (bars[0] === "") bars.shift();
  if (bars[bars.length - 1] === "") bars.pop();
  return bars.length > 0 ? bars : null;
}

/**
 * Lay progression rows out as lines of bars. A row of up to six bars stays on
 * one line, as it was written; a longer one is broken into fours.
 */
export function toBarLines(rows: readonly string[]): string[][] | null {
  const lines: string[][] = [];
  for (const row of rows) {
    const bars = splitBars(row);
    if (!bars) return null;
    const perLine = bars.length <= MAX_BARS_ON_ONE_LINE ? bars.length : BARS_PER_LINE;
    for (let i = 0; i < bars.length; i += perLine) {
      lines.push(bars.slice(i, i + perLine));
    }
  }
  return lines.length > 0 ? lines : null;
}
