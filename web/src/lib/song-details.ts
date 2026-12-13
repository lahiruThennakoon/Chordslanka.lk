/** The facts printed at the top of a chord sheet, beside the title. */
export type SongDetails = {
  keySignature: string | null;
  beat: string | null;
  capo: number | null;
};

/** The same facts as typed into a form, before they are checked. */
export type SongDetailsInput = {
  keySignature?: string | null;
  beat?: string | null;
  capo?: string | number | null;
};

export const COMMON_BEATS = ["4/4", "3/4", "6/8", "2/4", "12/8"] as const;

/** Roots as players usually write them: the sharp or flat name in common use. */
const KEY_ROOTS = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"] as const;

export const MAJOR_KEYS: readonly string[] = KEY_ROOTS.map((root) => `${root} Major`);
export const MINOR_KEYS: readonly string[] = KEY_ROOTS.map((root) => `${root} Minor`);

const ENHARMONIC: Record<string, string> = {
  Db: "C#",
  "D#": "Eb",
  Gb: "F#",
  "G#": "Ab",
  "A#": "Bb",
};

/**
 * Match a key written loosely ("d major", "Am", "G", "A#m") to the one on the
 * list. Returns null when it is not a key.
 */
export function normalizeKey(value: string): string | null {
  const match = value.trim().match(/^([A-Ga-g])([#b]?)\s*(.*)$/);
  if (!match) return null;
  const written = `${match[1]!.toUpperCase()}${match[2]}`;
  const root = ENHARMONIC[written] ?? written;
  if (!(KEY_ROOTS as readonly string[]).includes(root)) return null;

  const quality = match[3]!.trim();
  if (quality === "" || /^(maj|major|M)$/i.test(quality) && quality !== "m") {
    return `${root} Major`;
  }
  if (/^(m|min|minor)$/i.test(quality)) return `${root} Minor`;
  return null;
}

export type SongDetailsError = "invalid_key" | "invalid_beat" | "invalid_capo";

function wholeNumber(value: string | number | null | undefined): number | null | "bad" {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  if (!text) return null;
  return /^\d+$/.test(text) ? Number(text) : "bad";
}

/** Check and tidy what was entered. Every field is optional. */
export function parseSongDetails(
  input: SongDetailsInput,
): { ok: true; details: SongDetails } | { ok: false; error: SongDetailsError } {
  const typedKey = input.keySignature?.trim() || null;
  const keySignature = typedKey ? normalizeKey(typedKey) : null;
  if (typedKey && !keySignature) return { ok: false, error: "invalid_key" };

  const beat = input.beat?.replace(/\s+/g, "") || null;
  if (beat && !/^\d{1,2}\/(1|2|4|8|16)$/.test(beat)) {
    return { ok: false, error: "invalid_beat" };
  }

  const capo = wholeNumber(input.capo);
  if (capo === "bad" || (capo !== null && capo > 12)) {
    return { ok: false, error: "invalid_capo" };
  }

  return { ok: true, details: { keySignature, beat, capo: capo || null } };
}

export const songDetailsErrorText: Record<SongDetailsError, string> = {
  invalid_key: "Choose the key from the list.",
  invalid_beat: "Write the beat as two numbers, like 4/4 or 6/8.",
  invalid_capo: "Capo must be a fret from 0 to 12.",
};
