import Image from "next/image";
import Link from "next/link";
import logoPick from "@/assets/brand/logo-pick.png";
import { getDb } from "@/db";
import { ArtistSearch } from "@/components/site/artist-search";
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

const FEATURES = [
  { title: "Transpose", text: "Move any song to the key that suits your voice." },
  { title: "Chord shapes", text: "Guitar and keyboard diagrams for every chord." },
  { title: "Auto-scroll", text: "The page moves at your tempo while you play." },
  { title: "Find by lyrics", text: "Search a line you remember, not just the title." },
];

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
    <div className="space-y-14">
      <section className="hero-glow relative overflow-hidden rounded-3xl px-6 py-12 text-onink sm:px-12 sm:py-16">
        <div className="flex items-center justify-between gap-10">
          <div className="min-w-0 max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-onink/15 bg-onink/[0.06] px-3 py-1 text-xs font-medium text-onink/80">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              {counts.songs} {counts.songs === 1 ? "song" : "songs"} · {counts.artists}{" "}
              {counts.artists === 1 ? "artist" : "artists"}
            </p>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
              Sinhala songs,
              <br />
              <span className="bg-gradient-to-r from-[#fcd34d] to-[#f59e0b] bg-clip-text text-transparent">
                with the chords.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-onink/70">
              Every chord sits above the word you change on. Transpose to your voice, see
              the shapes, and let the page scroll while you play.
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
                className="h-13 w-full rounded-full bg-onink px-6 text-ink outline-none placeholder:text-ink/50 focus:ring-4 focus:ring-accent/50"
              />
              <button
                type="submit"
                className="h-13 shrink-0 rounded-full bg-accent px-7 font-semibold text-onaccent hover:bg-accent-strong"
              >
                Search
              </button>
            </form>
            {top.length > 0 ? (
              <p className="mt-5 flex flex-wrap items-center gap-2 text-sm text-onink/60">
                Popular now
                {top.slice(0, 3).map((song) => (
                  <Link
                    key={song.id}
                    href={`/songs/${song.id}`}
                    className="rounded-full border border-onink/15 px-3 py-1 font-lyric text-onink/85 hover:border-accent hover:text-[#fcd34d]"
                  >
                    {song.title}
                  </Link>
                ))}
              </p>
            ) : null}
          </div>
          <Image
            src={logoPick}
            alt=""
            priority
            sizes="(min-width: 1024px) 380px, 0px"
            className="hidden w-[380px] shrink-0 drop-shadow-2xl lg:block"
          />
        </div>
      </section>

      <ul className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((feature) => (
          <li key={feature.title} className="border-l-2 border-rose-600 pl-4">
            <h2 className="font-semibold">{feature.title}</h2>
            <p className="mt-0.5 text-sm text-zinc-600">{feature.text}</p>
          </li>
        ))}
      </ul>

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
          <div className="grid grid-cols-1 gap-x-8 gap-y-12 lg:grid-cols-2">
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
            <ArtistSearch>
              <ArtistChips artists={artists} />
            </ArtistSearch>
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

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-3xl border border-zinc-200 bg-white p-7">
          <h2 className="text-xl font-semibold tracking-tight">Missing a song?</h2>
          <p className="mt-1.5 text-zinc-600">
            Tell us which one. Requests decide what gets added next.
          </p>
          <Link
            href="/request"
            className="mt-5 inline-flex h-11 items-center rounded-full border border-zinc-300 px-5 text-sm font-semibold hover:border-rose-300 hover:text-rose-700"
          >
            Request a song
          </Link>
        </div>
        <div className="rounded-3xl bg-ink p-7 text-onink">
          <h2 className="text-xl font-semibold tracking-tight">Know the chords?</h2>
          <p className="mt-1.5 text-onink/70">
            Send a sheet as a photo, a PDF or typed text. Your name goes on the song page.
          </p>
          <Link
            href="/upload"
            className="mt-5 inline-flex h-11 items-center rounded-full bg-accent px-5 text-sm font-semibold text-onaccent hover:bg-accent-strong"
          >
            Add a song
          </Link>
        </div>
      </section>
    </div>
  );
}
