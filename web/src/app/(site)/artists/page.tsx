import type { Metadata } from "next";
import { getDb } from "@/db";
import { ArtistSearch } from "@/components/site/artist-search";
import { EmptyState, PageHeading } from "@/components/site/site-shell";
import { ArtistCards, LetterStrip } from "@/components/site/song-list";
import { LETTERS, listArtists } from "@/server/queries/catalog";

export const instant = false;

export const metadata: Metadata = {
  title: "Artists A–Z",
  description: "Every artist with chord sheets on Chordslanka.",
};

function bucket(name: string): string {
  const first = name.trim().charAt(0).toUpperCase();
  return first >= "A" && first <= "Z" ? first : "#";
}

type PageProps = { searchParams: Promise<{ letter?: string }> };

export default async function ArtistsPage({ searchParams }: PageProps) {
  const { letter: rawLetter } = await searchParams;
  const artists = await listArtists(getDb());
  const groups = new Map<string, typeof artists>();
  for (const artist of artists) {
    const key = bucket(artist.name);
    groups.set(key, [...(groups.get(key) ?? []), artist]);
  }
  const counts = Object.fromEntries([...groups].map(([key, list]) => [key, list.length]));

  // One letter at a time: seven hundred artists in one list is a very long way to scroll on a phone.
  const wanted = rawLetter === "other" ? "#" : (rawLetter?.toUpperCase() ?? "");
  const letter = groups.has(wanted) ? wanted : (LETTERS.find((candidate) => groups.has(candidate)) ?? "A");

  return (
    <>
      <PageHeading
        eyebrow="Browse"
        title="Artists"
        lead={`${artists.length} ${artists.length === 1 ? "artist" : "artists"} with songs on the site.`}
      />
      {artists.length === 0 ? (
        <EmptyState>No artists yet.</EmptyState>
      ) : (
        <ArtistSearch artists={artists}>
          <LetterStrip letters={LETTERS} counts={counts} current={letter} hrefPrefix="/artists?letter=" />
          <section className="mt-8">
            <h2 className="mb-4 flex items-center gap-4 font-mono text-2xl font-bold text-rose-700">
              {letter}
              <span className="font-sans text-sm font-normal text-zinc-500">
                {counts[letter]} {counts[letter] === 1 ? "artist" : "artists"}
              </span>
              <span aria-hidden className="h-px flex-1 bg-zinc-200" />
            </h2>
            <ArtistCards artists={groups.get(letter) ?? []} />
          </section>
        </ArtistSearch>
      )}
    </>
  );
}
