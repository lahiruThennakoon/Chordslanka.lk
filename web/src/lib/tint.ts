/** Colour and short labels derived from data, so every song and artist has a face. */

const PITCH: Record<string, number> = {
  C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6,
  G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11,
};

export type KeyTile = {
  /** Short form for a small tile: "G", "Am", "F#m". */
  label: string;
  /** Hue in degrees; null when the key is unknown. */
  hue: number | null;
};

/**
 * A key as a tile. Keys a fifth apart get neighbouring hues, so related keys
 * look related: C, G, D, A walk round the colour wheel.
 */
export function keyTile(keySignature: string | null | undefined): KeyTile {
  const match = keySignature?.trim().match(/^([A-G][#b]?)\s*(.*)$/);
  const pitch = match ? PITCH[match[1]!] : undefined;
  if (!match || pitch === undefined) return { label: "♪", hue: null };
  const minor = /^(m|min|minor)$/i.test(match[2]!.trim());
  const fifths = (pitch * 7) % 12;
  return { label: `${match[1]}${minor ? "m" : ""}`, hue: (fifths * 30 + 350) % 360 };
}

/** A steady hue for a name: the same artist is always the same colour. */
export function nameHue(name: string): number {
  let hash = 0;
  for (const char of name.trim().toLowerCase()) {
    hash = (hash * 31 + char.codePointAt(0)!) % 360;
  }
  return hash;
}

/** Up to two initials: "Milton Perera" gives "MP". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.slice(0, 2).map((word) => [...word][0]!.toUpperCase());
  return letters.join("") || "?";
}
