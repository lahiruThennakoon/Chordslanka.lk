export type ChordSegment = { chord: string; text: string };

/**
 * Pair each chord with the lyric text that sits under it.
 *
 * Chord strings record the column a chord starts at, which only lines up on
 * screen while both rows share one character grid. Sinhala has no monospaced
 * font, so the lyric row always falls back to a proportional one. Splitting the
 * lyric at the chord columns keeps the pairing intact whatever the font does.
 */
const COMBINING = /[\u0DCA-\u0DDF\u0DF2\u0DF3\u200D]/;

/**
 * A chord column can land between a consonant and its vowel sign, which would
 * render the pair as two broken glyphs. Move the cut past the whole cluster.
 */
function snapToClusterBoundary(text: string, index: number): number {
  let i = index;
  while (
    i < text.length &&
    (COMBINING.test(text[i]!) || text[i - 1] === "\u200D")
  ) {
    i++;
  }
  return i;
}

export function alignChordsToLyric(
  chords: string,
  lyric: string,
): ChordSegment[] {
  const marks: { chord: string; column: number }[] = [];
  const token = /\S+/g;
  let match: RegExpExecArray | null;
  while ((match = token.exec(chords)) !== null) {
    marks.push({ chord: match[0], column: match.index });
  }

  if (marks.length === 0) return [{ chord: "", text: lyric }];

  const cuts = marks.map((mark) => snapToClusterBoundary(lyric, mark.column));

  const segments: ChordSegment[] = [];
  if (cuts[0]! > 0) {
    segments.push({ chord: "", text: lyric.slice(0, cuts[0]) });
  }

  for (let i = 0; i < marks.length; i++) {
    segments.push({
      chord: marks[i]!.chord,
      text: lyric.slice(cuts[i]!, cuts[i + 1]),
    });
  }

  return segments;
}
