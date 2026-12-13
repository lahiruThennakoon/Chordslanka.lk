import Link from "next/link";
import { getDb } from "@/db";
import { EmptyState, SectionHeading } from "@/components/site/site-shell";
import { ArtistChips, LetterStrip, SongGrid, SongRows } from "@/components/site/song-list";
import {
  countSongsByLetter,
  getCatalogCounts,
  LETTERS,
  listRecentSongs,
  listTopArtists,
  listTopSongs,
} from "@/server/queries/catalog";

export const instant = false;

export default async function Home() {
  const db = getDb();
  const [top, recent, artists, letters, counts] = await Promise.all([
    listTopSongs(db, { limit: 8 }),
    listRecentSongs(db, 14),
    listTopArtists(db, { limit: 12 }),
    countSongsByLetter(db),
    getCatalogCounts(db),
  ]);

  return (
    <div className="space-y-12">
      <section className="rounded-2xl border border-zinc-200 bg-white px-6 py-10 sm:px-10 sm:py-14">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rose-700">
          {counts.songs} {counts.songs === 1 ? "song" : "songs"} · {counts.artists}{" "}
          {counts.artists === 1 ? "artist" : "artists"}
        </p>
        <h1 className="mt-3 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
          Sinhala songs, with the chords.
        </h1>
        <p className="mt-4 max-w-xl text-lg text-zinc-600">
          Every chord sits above the word you change on. Transpose to your voice, see the
          shapes, and let the page scroll while you play.
        </p>
        <form method="get" action="/search" role="search" className="mt-8 flex max-w-xl gap-2">
          <label htmlFor="home-search" className="sr-only">
            Search songs, artists or lyrics
          </label>
          <input
            id="home-search"
            type="search"
            name="q"
            minLength={2}
            placeholder="Song, artist or a line of the lyrics"
            className="h-12 w-full rounded-lg border border-zinc-300 px-4 outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-100"
          />
          <button
            type="submit"
            className="h-12 rounded-lg bg-rose-700 px-6 font-semibold text-white hover:bg-rose-800"
          >
            Search
          </button>
        </form>
      </section>

      {counts.songs === 0 ? (
        <EmptyState>
          No songs published yet.{" "}
          <Link href="/upload" className="font-medium text-rose-700 underline">
            Add the first one
          </Link>
          .
        </EmptyState>
      ) : (
        <>
          <div className="grid gap-10 lg:grid-cols-2">
            <section>
              <SectionHeading title="Most played this week" href="/top" />
              <SongRows songs={top} ranked />
            </section>
            <section>
              <SectionHeading title="Recently added" href="/new" />
              <SongRows songs={recent.slice(0, 8)} />
            </section>
          </div>

          <section>
            <SectionHeading title="Artists" href="/artists" linkLabel="All artists" />
            <ArtistChips artists={artists} />
          </section>

          <section>
            <SectionHeading title="Browse by title" href="/songs" linkLabel="All songs" />
            <LetterStrip letters={LETTERS} counts={letters} hrefPrefix="/songs?letter=" />
          </section>

          {recent.length > 8 ? (
            <section>
              <SectionHeading title="Also new" />
              <SongGrid songs={recent.slice(8)} />
            </section>
          ) : null}
        </>
      )}

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-6">
          <h2 className="text-lg font-semibold">Missing a song?</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Tell us which one. Requests decide what gets added next.
          </p>
          <Link
            href="/request"
            className="mt-4 inline-block rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:border-rose-300 hover:text-rose-700"
          >
            Request a song
          </Link>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-6">
          <h2 className="text-lg font-semibold">Know the chords?</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Send a sheet as a photo, a PDF or typed text. You are credited on the song page.
          </p>
          <Link
            href="/upload"
            className="mt-4 inline-block rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
          >
            Add a song
          </Link>
        </div>
      </section>
    </div>
  );
}
