const CHORD =
  /^[A-G][#b]?(?:maj|min|dim|aug|sus|add|m|M)?\d*(?:(?:maj|dim|aug|sus|add|[#b+-])\d*)*(?:\/[A-G][#b]?)?$/;

/** A single chord name such as Am, F#m7, Ebdim, Dsus4 or G/B. */
export function isChordName(token: string): boolean {
  return CHORD.test(token);
}

/**
 * The chord names inside one word of a row. Chords are often grouped or
 * offered as alternatives: "G/B", "(G/Ab/Am)", "[C,G]".
 */
export function chordParts(token: string): string[] {
  return token.split(/[()[\]/,]+/).filter(Boolean);
}

/** The marks that sit between chords in a progression: "-", "/", "x2", "(x2)", "N.C.". */
const FILLER = /^(?:[-–—/.%]+|\(?x\d+\)?|\(?\d+x\)?|N\.?C\.?)$/i;

const BAR_MARKER = /\s+bar\s*$/i;

/**
 * Writing BAR after a chord row ("G D C D G BAR") asks for it to be drawn as
 * bars, one chord to a bar, without typing the bar lines.
 */
export function hasBarMarker(row: string): boolean {
  return BAR_MARKER.test(row);
}

export function stripBarMarker(row: string): string {
  return row.replace(BAR_MARKER, "");
}

/**
 * Whether a row holds nothing but chords. Every word must be a chord, so a
 * lyric typed in Latin letters ("Eya mata hodin daane") is never mistaken for
 * one just because it contains a letter from A to G.
 */
export function isChordRow(line: string): boolean {
  const tokens = stripBarMarker(line).split(/[\s|]+/).filter(Boolean);
  let chords = 0;
  for (const token of tokens) {
    const parts = chordParts(token);
    if (parts.length > 0 && parts.every(isChordName)) {
      chords++;
      continue;
    }
    if (!FILLER.test(token)) return false;
  }
  return chords > 0;
}

/** Every distinct chord in the rows given, in the order it first appears. */
export function listChords(rows: readonly string[]): string[] {
  const seen = new Set<string>();
  for (const row of rows) {
    for (const token of row.split(/[\s|]+/)) {
      for (const part of chordParts(token)) {
        if (isChordName(part)) seen.add(part);
      }
    }
  }
  return [...seen];
}
