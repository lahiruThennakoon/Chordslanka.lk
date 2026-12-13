import { keyUsesFlats, transposeKeyLabel } from "@/lib/transpose";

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

/** The capo positions to offer, always including the one the sheet was written with. */
export function capoFrets(writtenCapo: number): number[] {
  const top = Math.max(MAX_CAPO_FRET, Math.min(writtenCapo, 11));
  return Array.from({ length: top + 1 }, (_, fret) => fret);
}
