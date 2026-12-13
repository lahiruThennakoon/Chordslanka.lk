const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLAT_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const FLAT_TO_SHARP: Record<string, string> = { Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#" };

function pitchClass(note: string): number {
  return NOTES.indexOf(FLAT_TO_SHARP[note] ?? note);
}

/** Chord qualities the diagrams know, as semitones above the root. */
const QUALITIES: Record<string, { intervals: number[]; label: string }> = {
  "": { intervals: [0, 4, 7], label: "major" },
  m: { intervals: [0, 3, 7], label: "minor" },
  "7": { intervals: [0, 4, 7, 10], label: "seventh" },
  m7: { intervals: [0, 3, 7, 10], label: "minor seventh" },
  maj7: { intervals: [0, 4, 7, 11], label: "major seventh" },
  "6": { intervals: [0, 4, 7, 9], label: "sixth" },
  m6: { intervals: [0, 3, 7, 9], label: "minor sixth" },
  "9": { intervals: [0, 4, 7, 10, 14], label: "ninth" },
  add9: { intervals: [0, 4, 7, 14], label: "added ninth" },
  sus4: { intervals: [0, 5, 7], label: "suspended fourth" },
  sus2: { intervals: [0, 2, 7], label: "suspended second" },
  "7sus4": { intervals: [0, 5, 7, 10], label: "seventh suspended fourth" },
  dim: { intervals: [0, 3, 6], label: "diminished" },
  dim7: { intervals: [0, 3, 6, 9], label: "diminished seventh" },
  m7b5: { intervals: [0, 3, 6, 10], label: "half-diminished" },
  aug: { intervals: [0, 4, 8], label: "augmented" },
  "5": { intervals: [0, 7], label: "power chord" },
};

const QUALITY_ALIASES: Record<string, string> = {
  min: "m",
  M: "",
  maj: "",
  M7: "maj7",
  min7: "m7",
  sus: "sus4",
  "+": "aug",
  "7sus": "7sus4",
  "m7-5": "m7b5",
};

export type ParsedChord = {
  /** As written, minus any bass note: "F#m7". */
  name: string;
  root: string;
  quality: string;
  /** In words: "F# minor seventh". */
  spoken: string;
  intervals: number[];
  /** False when the quality was not recognised and the plain triad stands in. */
  exact: boolean;
};

/** Read a chord name. A bass note after a slash is ignored: the shape is the chord's. */
export function parseChord(chord: string): ParsedChord | null {
  const match = chord.trim().match(/^([A-G][#b]?)([^/]*)/);
  if (!match) return null;
  const root = match[1]!;
  const written = match[2]!;
  const known = QUALITY_ALIASES[written] ?? written;

  let quality = known;
  let exact = true;
  if (!(quality in QUALITIES)) {
    // Fall back to the triad the name starts with: "m9" plays as minor.
    exact = false;
    quality = /^m(?!aj)/.test(known) ? "m" : "";
  }
  const { intervals, label } = QUALITIES[quality]!;
  return {
    name: `${root}${written}`,
    root,
    quality,
    spoken: `${root} ${label}`,
    intervals,
    exact,
  };
}

/** The chord's notes from the root up, spelled with flats when the root is flat. */
export function chordNotes(chord: ParsedChord): string[] {
  const names = chord.root.endsWith("b") ? FLAT_NAMES : NOTES;
  const root = pitchClass(chord.root);
  return chord.intervals.map((interval) => names[(root + interval) % 12]!);
}

/** Pitch classes (0 = C) to light up on a keyboard. */
export function chordPitchClasses(chord: ParsedChord): number[] {
  const root = pitchClass(chord.root);
  return chord.intervals.map((interval) => (root + interval) % 12);
}

/** Fret per string from low E to high e; -1 is a muted string, 0 an open one. */
export type GuitarShape = {
  frets: number[];
  /** The fret a barre lies across, if the shape needs one. */
  barre: number | null;
};

const X = -1;

/** The open shapes every player learns first; they beat a barre when they exist. */
const OPEN_SHAPES: Record<string, number[]> = {
  C: [X, 3, 2, 0, 1, 0],
  D: [X, X, 0, 2, 3, 2],
  E: [0, 2, 2, 1, 0, 0],
  G: [3, 2, 0, 0, 0, 3],
  A: [X, 0, 2, 2, 2, 0],
  Am: [X, 0, 2, 2, 1, 0],
  Dm: [X, X, 0, 2, 3, 1],
  Em: [0, 2, 2, 0, 0, 0],
  A7: [X, 0, 2, 0, 2, 0],
  B7: [X, 2, 1, 2, 0, 2],
  C7: [X, 3, 2, 3, 1, 0],
  D7: [X, X, 0, 2, 1, 2],
  E7: [0, 2, 0, 1, 0, 0],
  G7: [3, 2, 0, 0, 0, 1],
  Am7: [X, 0, 2, 0, 1, 0],
  Dm7: [X, X, 0, 2, 1, 1],
  Em7: [0, 2, 0, 0, 0, 0],
  Cmaj7: [X, 3, 2, 0, 0, 0],
  Dmaj7: [X, X, 0, 2, 2, 2],
  Fmaj7: [X, X, 3, 2, 1, 0],
  Gmaj7: [3, 2, 0, 0, 0, 2],
  Amaj7: [X, 0, 2, 1, 2, 0],
  Cadd9: [X, 3, 2, 0, 3, 0],
  Dsus4: [X, X, 0, 2, 3, 3],
  Dsus2: [X, X, 0, 2, 3, 0],
  Asus4: [X, 0, 2, 2, 3, 0],
  Asus2: [X, 0, 2, 2, 0, 0],
  Esus4: [0, 2, 2, 2, 0, 0],
};

/** Movable shapes with the root on the low E string, as offsets from the root fret. */
const E_SHAPES: Record<string, (number | null)[]> = {
  "": [0, 2, 2, 1, 0, 0],
  m: [0, 2, 2, 0, 0, 0],
  "7": [0, 2, 0, 1, 0, 0],
  m7: [0, 2, 0, 0, 0, 0],
  maj7: [0, null, 1, 1, 0, null],
  sus4: [0, 2, 2, 2, 0, 0],
  "7sus4": [0, 2, 0, 2, 0, 0],
  "5": [0, 2, 2, null, null, null],
};

/** Movable shapes with the root on the A string. */
const A_SHAPES: Record<string, (number | null)[]> = {
  "": [null, 0, 2, 2, 2, 0],
  m: [null, 0, 2, 2, 1, 0],
  "7": [null, 0, 2, 0, 2, 0],
  m7: [null, 0, 2, 0, 1, 0],
  maj7: [null, 0, 2, 1, 2, 0],
  "6": [null, 0, 2, 2, 2, 2],
  m6: [null, 0, 2, 2, 1, 2],
  sus4: [null, 0, 2, 2, 3, 0],
  sus2: [null, 0, 2, 2, 0, 0],
  "7sus4": [null, 0, 2, 0, 3, 0],
  dim: [null, 0, 1, 2, 1, null],
  m7b5: [null, 0, 1, 0, 1, null],
  aug: [null, 0, 3, 2, 2, 1],
  add9: [null, 0, 2, 4, 2, 0],
  "5": [null, 0, 2, 2, null, null],
};

const SHARP_OF_FLAT_NAME = (name: string) =>
  name.replace(/^([A-G]b)/, (flat) => FLAT_TO_SHARP[flat] ?? flat);

function place(shape: (number | null)[], rootFret: number): GuitarShape {
  const frets = shape.map((offset) => (offset === null ? X : offset + rootFret));
  return { frets, barre: rootFret > 0 ? rootFret : null };
}

/**
 * A way to finger the chord: the familiar open shape when there is one,
 * otherwise whichever barre shape sits lower on the neck.
 */
export function guitarShape(chord: ParsedChord): GuitarShape | null {
  const key = `${SHARP_OF_FLAT_NAME(chord.root)}${chord.quality}`;
  const open = OPEN_SHAPES[key] ?? OPEN_SHAPES[`${chord.root}${chord.quality}`];
  if (open) return { frets: open, barre: null };

  const root = pitchClass(chord.root);
  const candidates: GuitarShape[] = [];
  const onLowE = (root - 4 + 12) % 12; // the low E string is an E
  const onA = (root - 9 + 12) % 12; // the A string is an A
  if (E_SHAPES[chord.quality]) candidates.push(place(E_SHAPES[chord.quality]!, onLowE));
  if (A_SHAPES[chord.quality]) candidates.push(place(A_SHAPES[chord.quality]!, onA));
  if (candidates.length === 0) return null;

  const highest = (shape: GuitarShape) => Math.max(...shape.frets);
  return candidates.sort((a, b) => highest(a) - highest(b))[0]!;
}
