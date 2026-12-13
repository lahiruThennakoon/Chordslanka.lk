/** How many bars sit on one line of the grid; four reads at a glance on a phone. */
export const BARS_PER_LINE = 4;

/**
 * Split a progression row into its bars. "|Am | - | C | - |" and
 * "G / Em / G / Em" both give four; a row with no separators is not a
 * progression and gives null.
 */
export function splitBars(row: string): string[] | null {
  const separator = row.includes("|") ? /\|+/ : /\s+\/\s+|\s+\/$/.test(row) ? /\s+\/(?:\s+|$)/ : null;
  if (!separator) return null;

  const bars = row.split(separator).map((bar) => bar.trim().replace(/\s+/g, " "));
  // The row's own opening and closing bar lines leave empty ends behind.
  if (bars[0] === "") bars.shift();
  if (bars[bars.length - 1] === "") bars.pop();
  return bars.length > 0 ? bars : null;
}

/** Lay progression rows out as lines of at most four bars each. */
export function toBarLines(rows: readonly string[]): string[][] | null {
  const lines: string[][] = [];
  for (const row of rows) {
    const bars = splitBars(row);
    if (!bars) return null;
    for (let i = 0; i < bars.length; i += BARS_PER_LINE) {
      lines.push(bars.slice(i, i + BARS_PER_LINE));
    }
  }
  return lines.length > 0 ? lines : null;
}
