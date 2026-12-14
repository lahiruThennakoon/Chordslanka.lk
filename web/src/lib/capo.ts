import { keyUsesFlats, transposeChord, transposeKeyLabel } from "@/lib/transpose";

/** Capo positions offered; past the ninth fret a guitar has little neck left. */
export const MAX_CAPO_FRET = 9;

export type CapoView = {
  /** The key the song sounds in, whatever shapes are fingered: "Fm". */
  soundingKey: string;
  /** The key the fingered shapes belong to: "Em" with a capo on the first fret. */
  shapeKey: string;
  /** Semitones to move the chords as written to get the shapes to show. */
  chordShift: number;
  /** Whether the shown chords read better with flats. */
  flats: boolean;
};

/**
 * Work out what to show for a capo position.
 *
 * A sheet is stored the way its writer played it. One written with a capo on
 * the first fret holds Em shapes but sounds in Fm, so without a capo the
 * chords move up by the written capo; each fret the player then adds moves
 * them back down one. Transposing moves the sound, and the shapes with it.
 */
export function capoView(
  writtenKey: string,
  writtenCapo: number,
  transpose: number,
  capoFret: number,
): CapoView {
  const chordShift = writtenCapo + transpose - capoFret;
  const soundShift = writtenCapo + transpose;
  const spell = (shift: number) => {
    const flats = keyUsesFlats(transposeKeyLabel(writtenKey, shift));
    return { flats, key: transposeKeyLabel(writtenKey, shift, flats) };
  };
  const shape = spell(chordShift);
  return {
    soundingKey: spell(soundShift).key,
    shapeKey: shape.key,
    chordShift,
    flats: shape.flats,
  };
}

/** The capo positions to offer, always including the one in use and the one the sheet was written with. */
export function capoFrets(writtenCapo: number, currentFret = 0): number[] {
  const top = Math.max(MAX_CAPO_FRET, Math.min(Math.max(writtenCapo, currentFret), 11));
  return Array.from({ length: top + 1 }, (_, fret) => fret);
}

/**
 * How a player wants the chords: as written, at the easiest capo (their own
 * favourite shapes, once they have named them), with no capo, or at a fret
 * they picked.
 */
export type CapoMode = "original" | "easy" | "none" | "custom";

/** Open-position shapes, by suffix, for each root that has one. 1 is easy; a half is playable but awkward. */
const OPEN_SHAPES: Record<string, Record<string, number>> = {
  C: { "": 1, "7": 1, maj7: 1, add9: 1, "6": 0.5 },
  D: { "": 1, m: 1, "7": 1, m7: 1, maj7: 1, sus4: 1, sus2: 1, "6": 0.5 },
  E: { "": 1, m: 1, "7": 1, m7: 1, sus4: 1, "6": 0.5 },
  F: { "": 0.5, maj7: 1 },
  G: { "": 1, "7": 1, maj7: 0.5, "6": 1, sus4: 0.5 },
  A: { "": 1, m: 1, "7": 1, m7: 1, maj7: 1, sus4: 1, sus2: 1, "6": 0.5 },
  B: { "7": 1, m: 0.5, m7: 0.5 },
};

const NATURAL: Record<string, string> = { Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#" };

/** How comfortably one chord sits in open position: 1 easy, 0 a barre chord. */
export function chordEase(chord: string): number {
  const match = /^([A-G][#b]?)([^/]*)/.exec(chord.trim());
  if (!match) return 0;
  const root = NATURAL[match[1]!] ?? match[1]!;
  const suffix = match[2]!.replace(/^min/, "m").replace(/^M7/, "maj7");
  return OPEN_SHAPES[root]?.[suffix] ?? 0;
}

/** Each fret up the neck costs a little, so of two equally easy positions the lower wins. */
const FRET_COST = 0.03;
/** Past the seventh fret the shapes get cramped; not worth suggesting. */
const MAX_EASY_FRET = 7;

/**
 * The capo fret that leaves the most open chords, for chords given as they
 * sound with no capo. Zero when no capo already plays as easily as any.
 */
export function easyCapoFret(soundingChords: readonly string[]): number {
  if (soundingChords.length === 0) return 0;
  let best = 0;
  let bestScore = -Infinity;
  for (let fret = 0; fret <= MAX_EASY_FRET; fret++) {
    const ease =
      soundingChords.reduce((sum, chord) => sum + chordEase(transposeChord(chord, -fret)), 0) /
      soundingChords.length;
    const score = ease - fret * FRET_COST;
    if (score > bestScore + 1e-9) {
      best = fret;
      bestScore = score;
    }
  }
  return best;
}

/** The fret each mode puts the capo on. */
export function capoFretFor(mode: CapoMode, writtenCapo: number, easyFret: number, customFret: number): number {
  if (mode === "original") return writtenCapo;
  if (mode === "easy") return easyFret;
  if (mode === "none") return 0;
  return customFret;
}

/** The key a song sounds in, for lists: the written key moved up by the written capo. */
export function soundingKeyOf(keySignature: string | null, capo: number | null): string | null {
  if (!keySignature) return null;
  return capo && capo > 0 ? capoView(keySignature, capo, 0, 0).soundingKey : keySignature;
}

const PITCH: Record<string, number> = {
  C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6,
  G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11,
};

/** The root and mode of a key label such as "Dm", "F# minor" or "G Major". */
function keyParts(label: string): { pitch: number; minor: boolean } | null {
  const match = /^\s*([A-G][#b]?)\s*(m(?!aj))?/i.exec(label);
  if (!match) return null;
  const root = match[1]!.charAt(0).toUpperCase() + match[1]!.slice(1);
  const pitch = PITCH[root];
  return pitch === undefined ? null : { pitch, minor: Boolean(match[2]) };
}

/**
 * The family of shapes a key is played with, as the pitch of its major key.
 * Am and C share one set of chord shapes, so both give the same family; a
 * player who likes one is at home in the other.
 */
export function shapeFamilyOf(shapeKey: string): number | null {
  const key = keyParts(shapeKey);
  if (!key) return null;
  return key.minor ? (key.pitch + 3) % 12 : key.pitch;
}

/** The capo fret that lets a song sounding in this key be played with a family of shapes. */
export function fretForShapeFamily(soundingKey: string, family: number): number | null {
  const key = keyParts(soundingKey);
  if (!key) return null;
  const shapeRoot = key.minor ? (family + 9) % 12 : family;
  return (key.pitch - shapeRoot + 12) % 12;
}

/** Keys whose own chords sit in open position: the shapes worth choosing as a habit. */
const OPEN_MAJOR = new Set([0, 2, 4, 7, 9]); // C D E G A
const OPEN_MINOR = new Set([9, 4, 2]); // Am Em Dm

/** Whether a key's shapes are open chords: "Am" and "G" are, "Gm" and "Bb" are not. */
export function isOpenShapeKey(shapeKey: string): boolean {
  const key = keyParts(shapeKey);
  if (!key) return false;
  return (key.minor ? OPEN_MINOR : OPEN_MAJOR).has(key.pitch);
}
