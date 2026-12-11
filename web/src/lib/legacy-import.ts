export const LEGACY_CONTRIBUTOR_NAME = "Chordslanka Legacy";

export type LegacyFileFields = { title: string; artist: string };

const SEPARATOR = /\s+[-–—]\s+/;

/**
 * Archive scans are usually named "Artist - Title.pdf". Anything without that
 * separator is taken as a title, leaving the artist blank for the reviewer
 * rather than guessing at it.
 */
export function parseLegacyFilename(filename: string): LegacyFileFields {
  const stem = filename
    .replace(/^.*[/\\]/, "")
    .replace(/\.[A-Za-z0-9]{1,5}$/, "")
    .replace(/_+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!stem) return { title: "", artist: "" };

  const parts = stem.split(SEPARATOR);
  if (parts.length >= 2) {
    const artist = parts[0]!.trim();
    const title = parts.slice(1).join(" - ").trim();
    if (artist && title) return { title, artist };
  }

  return { title: stem, artist: "" };
}
