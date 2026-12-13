/** The facts printed at the top of a chord sheet, beside the title. */
export type SongDetails = {
  keySignature: string | null;
  beat: string | null;
  tempoBpm: number | null;
  capo: number | null;
};

/** The same facts as typed into a form, before they are checked. */
export type SongDetailsInput = {
  keySignature?: string | null;
  beat?: string | null;
  tempoBpm?: string | number | null;
  capo?: string | number | null;
};

export const COMMON_BEATS = ["4/4", "3/4", "6/8", "2/4", "12/8"] as const;

export type SongDetailsError = "invalid_beat" | "invalid_tempo" | "invalid_capo";

function wholeNumber(value: string | number | null | undefined): number | null | "bad" {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  if (!text) return null;
  return /^\d+$/.test(text) ? Number(text) : "bad";
}

/** Check and tidy what was typed. Every field is optional. */
export function parseSongDetails(
  input: SongDetailsInput,
): { ok: true; details: SongDetails } | { ok: false; error: SongDetailsError } {
  const beat = input.beat?.replace(/\s+/g, "") || null;
  if (beat && !/^\d{1,2}\/(1|2|4|8|16)$/.test(beat)) {
    return { ok: false, error: "invalid_beat" };
  }

  const tempoBpm = wholeNumber(input.tempoBpm);
  if (tempoBpm === "bad" || (tempoBpm !== null && (tempoBpm < 30 || tempoBpm > 300))) {
    return { ok: false, error: "invalid_tempo" };
  }

  const capo = wholeNumber(input.capo);
  if (capo === "bad" || (capo !== null && capo > 12)) {
    return { ok: false, error: "invalid_capo" };
  }

  return {
    ok: true,
    details: {
      keySignature: input.keySignature?.trim() || null,
      beat,
      tempoBpm,
      capo: capo || null,
    },
  };
}

export const songDetailsErrorText: Record<SongDetailsError, string> = {
  invalid_beat: "Write the beat as two numbers, like 4/4 or 6/8.",
  invalid_tempo: "Tempo must be a whole number from 30 to 300.",
  invalid_capo: "Capo must be a fret from 0 to 12.",
};
