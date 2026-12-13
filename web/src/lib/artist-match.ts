export type ArtistEntry = { id: string; name: string; songs: number; photoUrl?: string | null };

const fold = (text: string) => text.toLowerCase().replace(/\s+/g, " ").trim();

/**
 * Artists whose name contains every word typed, in any order. Names that
 * start with the query come first, then names with a word that starts with
 * it, then the rest; within each group the artist with more songs leads.
 */
export function matchArtists<T extends ArtistEntry>(artists: T[], rawQuery: string, limit = 30): T[] {
  const query = fold(rawQuery);
  if (!query) return [];
  const words = query.split(" ");

  const scored: { artist: T; rank: number }[] = [];
  for (const artist of artists) {
    const name = fold(artist.name);
    if (!words.every((word) => name.includes(word))) continue;
    const rank = name.startsWith(query) ? 0 : name.split(" ").some((part) => part.startsWith(words[0])) ? 1 : 2;
    scored.push({ artist, rank });
  }

  return scored
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        b.artist.songs - a.artist.songs ||
        a.artist.name.localeCompare(b.artist.name),
    )
    .slice(0, limit)
    .map((entry) => entry.artist);
}
