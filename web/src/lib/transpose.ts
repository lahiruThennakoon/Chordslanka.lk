import { isChordName } from "@/lib/chord-token";

const SHARPS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLATS = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

function noteIndex(note: string): number {
  const sharp = SHARPS.indexOf(note);
  return sharp >= 0 ? sharp : FLATS.indexOf(note);
}

/**
 * Move one note name. With no spelling asked for, a flat stays a flat and
 * everything else is written sharp.
 */
export function transposeNote(note: string, semitones: number, flats?: boolean): string {
  const index = noteIndex(note);
  if (index < 0) return note;
  const moved = (((index + semitones) % 12) + 12) % 12;
  return ((flats ?? note.endsWith("b")) ? FLATS : SHARPS)[moved]!;
}

/** Keys whose signature is written in flats, as pitch classes. */
const FLAT_MAJOR = new Set([5, 10, 3, 8, 1]); // F Bb Eb Ab Db
const FLAT_MINOR = new Set([2, 7, 0, 5, 10]); // Dm Gm Cm Fm Bbm

/**
 * Whether a key reads better in flats: F major has Bb, not A#. The key may be
 * a label ("D Major", "A minor") or a chord standing in for one ("Am").
 */
export function keyUsesFlats(key: string): boolean {
  const match = key.trim().match(/^([A-G][#b]?)(.*)$/);
  if (!match) return false;
  const index = noteIndex(match[1]!);
  const rest = match[2]!.trim();
  const minor = /^m(?!aj)/.test(rest) || /minor/i.test(rest);
  return (minor ? FLAT_MINOR : FLAT_MAJOR).has(index);
}

/** Move a chord such as F#m7 or G/B; anything that is not a chord is returned as is. */
export function transposeChord(chord: string, semitones: number, flats?: boolean): string {
  if (semitones % 12 === 0 || !isChordName(chord)) return chord;
  return chord.replace(/(^|\/)([A-G][#b]?)/g, (_, lead: string, note: string) =>
    `${lead}${transposeNote(note, semitones, flats)}`,
  );
}

/**
 * Transpose a whole chord row. Each chord keeps the column it started at,
 * because that column is what places it over its syllable; a chord that grew
 * (C to C#) only pushes its neighbour when they would otherwise touch.
 */
export function transposeChordRow(row: string, semitones: number, flats?: boolean): string {
  if (semitones % 12 === 0) return row;

  let out = "";
  const piece = /[^\s|]+|\|+/g;
  let match: RegExpExecArray | null;
  while ((match = piece.exec(row)) !== null) {
    const text = match[0].startsWith("|")
      ? match[0]
      : match[0]
          // Keep the brackets, slashes and commas of "(G/Ab/Am)" in place.
          .split(/([()[\]/,]+)/)
          .map((part) => transposeChord(part, semitones, flats))
          .join("");

    if (match.index > out.length) out += " ".repeat(match.index - out.length);
    else if (out.length > 0 && !out.endsWith(" ") && !out.endsWith("|") && !text.startsWith("|")) {
      out += " ";
    }
    out += text;
  }
  return out;
}

/** Transpose a key label such as "D Major" or "F#m", leaving the wording alone. */
export function transposeKeyLabel(label: string, semitones: number, flats?: boolean): string {
  const match = label.trim().match(/^([A-G][#b]?)(.*)$/);
  if (!match) return label;
  return `${transposeNote(match[1]!, semitones, flats)}${match[2]}`;
}
