import { normalizeExtractedContent } from "@/lib/legacy-extraction/parse-extraction-response";
import { parseMonospaceChordSheet } from "@/lib/legacy-extraction/parse-monospace-chord-sheet";
import type { SongContent } from "@/lib/song-content";

/** Turn a sheet typed as chords-over-lyrics text into song content. */
export function parseTypedChordSheet(text: string): SongContent {
  // Tabs would shift every chord by an unknown amount.
  const spaced = text.replace(/\t/g, "    ");
  return normalizeExtractedContent(parseMonospaceChordSheet(spaced, { typed: true }));
}
