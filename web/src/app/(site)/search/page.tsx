import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/db";
import { EmptyState, PageHeading, SectionHeading } from "@/components/site/site-shell";
import { ArtistChips, SongRows } from "@/components/site/song-list";
import { searchCatalog } from "@/server/queries/catalog";
import { searchAllowed } from "@/server/search-limit";

export const instant = false;

export const metadata: Metadata = { title: "Search", robots: { index: false } };

type PageProps = { searchParams: Promise<{ q?: string }> };

export default async function SearchPage({ searchParams }: PageProps) {
  const { q: rawQ } = await searchParams;
  const q = rawQ?.trim() ?? "";
  const empty = { songs: [], artists: [] };
  const [allowed, found] =
    q.length >= 2 ? await Promise.all([searchAllowed(), searchCatalog(getDb(), q)]) : [true, empty];
  const results = allowed ? found : empty;
  const nothing = results.songs.length === 0 && results.artists.length === 0;

  return (
    <>
      <PageHeading
        eyebrow="Search"
        title={q.length >= 2 ? `Results for “${q}”` : "Find a song"}
        lead="Search by song title, artist, or any line you remember from the lyrics."
      />

      <form method="get" action="/search" role="search" className="mb-8 flex max-w-xl gap-2">
        <label htmlFor="page-search" className="sr-only">
          Search
        </label>
        <input
          id="page-search"
          type="search"
          name="q"
          defaultValue={q}
          minLength={2}
          placeholder="Song, artist or a line of the lyrics"
          className="h-12 w-full rounded-full border border-zinc-300 bg-white px-5 outline-none focus:border-rose-600 focus:ring-4 focus:ring-rose-100"
        />
        <button
          type="submit"
          className="h-12 shrink-0 rounded-full bg-accent px-6 font-semibold text-onaccent hover:bg-accent-strong"
        >
          Search
        </button>
      </form>

      {q.length > 0 && q.length < 2 ? (
        <EmptyState>Type at least two characters.</EmptyState>
      ) : q.length >= 2 && nothing ? (
        <EmptyState>
          Nothing matched “{q}”. Check the spelling, try fewer words, or{" "}
          <Link
            href={`/request?title=${encodeURIComponent(q)}`}
            className="font-medium text-rose-700 underline"
          >
            request the song
          </Link>
          .
        </EmptyState>
      ) : (
        <div className="space-y-10">
          {results.artists.length > 0 ? (
            <section>
              <SectionHeading title="Artists" />
              <ArtistChips artists={results.artists} />
            </section>
          ) : null}
          {results.songs.length > 0 ? (
            <section>
              <SectionHeading title={`Songs (${results.songs.length})`} />
              <SongRows
                songs={results.songs}
                detail={(song) =>
                  song.lyricLine ? (
                    <span className="mt-0.5 block truncate font-lyric text-sm italic text-zinc-500">
                      “…{song.lyricLine}…”
                    </span>
                  ) : null
                }
              />
            </section>
          ) : null}
        </div>
      )}
    </>
  );
}
