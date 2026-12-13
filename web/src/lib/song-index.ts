import { listChords } from "@/lib/chord-token";
import { isChordOnlyPlaceholder, isDividerLine, type SongContent } from "@/lib/song-content";

const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLAT_TO_SHARP: Record<string, string> = { Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#" };

function pitchClass(note: string): number {
  return NOTES.indexOf(FLAT_TO_SHARP[note] ?? note);
}

export type SongIndex = {
  /** Distinct chords as if the song were in C, spelled with sharps. */
  chords: string[];
  /** Lower-cased lyrics joined by newlines. */
  searchText: string;
};

const MAX_SEARCH_TEXT = 20000;

/**
 * What the catalogue needs to know about a song beyond its text: which chords
 * it uses, independent of key, and its words for lyric search. Recomputed
 * whenever the song is saved so it can never drift from the sheet.
 */
export function buildSongIndex(content: SongContent, keySignature: string | null): SongIndex {
  const written = listChords(content.lines.map((line) => line.chords ?? ""));

  // The stated key, or failing that the first chord, stands for "home".
  const home = (keySignature ?? written[0] ?? "").match(/^[A-G][#b]?/)?.[0];
  const shift = home ? -pitchClass(home) : 0;
  // Every root is respelled, even with no shift, so Bb and A# are one chord.
  const chords = [
    ...new Set(
      written.map((chord) =>
        chord.replace(/(^|\/)([A-G][#b]?)/g, (_, lead: string, note: string) =>
          `${lead}${NOTES[(((pitchClass(note) + shift) % 12) + 12) % 12]}`,
        ),
      ),
    ),
  ];

  const searchText = content.lines
    .map((line) => line.lyric.trim())
    .filter((lyric) => lyric && !isChordOnlyPlaceholder(lyric) && !isDividerLine(lyric))
    .join("\n")
    .toLowerCase()
    .slice(0, MAX_SEARCH_TEXT);

  return { chords, searchText };
}
