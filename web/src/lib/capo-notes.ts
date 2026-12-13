import { isDividerLine, type SongLine } from "@/lib/song-content";

/**
 * Notes to the player typed into the sheet as if they were lyrics:
 * "Capo on first Eminor", "No Capo Fminor", "Original Key Bbm". The page
 * already shows key and capo, and the transposer does the rest.
 */

const CAPO = /\bcapo\b|\bcapo(?=\d|on)/i;
const KEY_NOTE = /\btranspose\b|^\W*original key\b/i;
/** The tail of a note split over lines: "Eminor", "6th fret Aminor", "6th (transpose to Aminor)". */
const KEY_ONLY =
  /^\W*(\d+(st|nd|rd|th)?\s*(fret)?\W*)?[A-G]\s*(#|b|sharp|flat)?\s*(m|min|minor|maj|major)?\d*\W*$/i;

const hasChords = (line: SongLine) => Boolean(line.chords && line.chords.trim());

/**
 * Drop capo and key notes. A line that names a capo goes wherever it is.
 * "Transpose to…", "Original key…" and a bare key name are only taken from the
 * opening of the sheet, before the first chords, where such notes live; lower
 * down a short line like "A" could be a lyric.
 */
export function stripCapoNotes(lines: readonly SongLine[]): SongLine[] {
  const firstChords = lines.findIndex(hasChords);
  const openingEnd = firstChords === -1 ? lines.length : firstChords;

  const kept: SongLine[] = [];
  let previousDropped = false;
  lines.forEach((line, index) => {
    let drop = false;
    if (!hasChords(line)) {
      const text = line.lyric.trim();
      if (CAPO.test(text)) drop = true;
      else if (index < openingEnd && KEY_NOTE.test(text)) drop = true;
      else if (index < openingEnd && previousDropped && KEY_ONLY.test(text)) drop = true;
    }
    previousDropped = drop;
    if (!drop) kept.push(line);
  });

  if (kept.length === lines.length) return [...lines];
  // A rule that divided the note from the song now divides nothing.
  while (kept.length > 0 && !hasChords(kept[0]!) && isDividerLine(kept[0]!.lyric)) kept.shift();
  return kept;
}
