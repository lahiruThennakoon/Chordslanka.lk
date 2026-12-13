import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/db";
import { EmptyState, PageHeading } from "@/components/site/site-shell";
import { LetterStrip } from "@/components/site/song-list";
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

const anchor = (letter: string) => `letter-${letter === "#" ? "other" : letter}`;

export default async function ArtistsPage() {
  const artists = await listArtists(getDb());
  const groups = new Map<string, typeof artists>();
  for (const artist of artists) {
    const key = bucket(artist.name);
    groups.set(key, [...(groups.get(key) ?? []), artist]);
  }
  const counts = Object.fromEntries([...groups].map(([key, list]) => [key, list.length]));

  return (
    <>
      <PageHeading
        title="Artists"
        lead={`${artists.length} ${artists.length === 1 ? "artist" : "artists"} with songs on the site.`}
      />
      {artists.length === 0 ? (
        <EmptyState>No artists yet.</EmptyState>
      ) : (
        <>
          <LetterStrip letters={LETTERS} counts={counts} hrefPrefix="#letter-" />
          <div className="mt-8 space-y-8">
            {LETTERS.filter((letter) => groups.has(letter)).map((letter) => (
              <section key={letter} id={anchor(letter)} className="scroll-mt-6">
                <h2 className="mb-3 flex items-center gap-3 font-mono text-sm font-bold text-rose-700">
                  {letter}
                  <span aria-hidden className="h-px flex-1 bg-zinc-200" />
                </h2>
                <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
                  {groups.get(letter)!.map((artist) => (
                    <li key={artist.id}>
                      <Link
                        href={`/artists/${artist.id}`}
                        className="group flex items-baseline justify-between gap-3 rounded-md px-2 py-1.5 hover:bg-white"
                      >
                        <span className="truncate font-lyric font-medium group-hover:text-rose-700">
                          {artist.name}
                        </span>
                        <span className="shrink-0 text-xs tabular-nums text-zinc-500">
                          {artist.songs} {artist.songs === 1 ? "song" : "songs"}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  );
}
