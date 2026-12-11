import Link from "next/link";
import { getDb } from "@/db";
import { listRecentPublishedSongs } from "@/server/queries/recent-published-songs";

export const instant = false;

export default async function Home() {
  const recent = await listRecentPublishedSongs(getDb());

  return (
    <div className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
      <header className="border-b border-zinc-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <span className="font-semibold tracking-tight">Chordslanka</span>
          <Link
            href="/upload"
            className="text-sm text-zinc-600 hover:text-zinc-900"
          >
            Upload
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
        <section className="rounded-lg border border-zinc-200 bg-white p-6">
          <h1 className="text-3xl font-semibold tracking-tight">
            Sinhala songs, with the chords
          </h1>
          <p className="mt-2 text-zinc-600">
            Chord sheets you can play from, with every chord sitting above the
            word you change on.
          </p>

          <form className="mt-6 flex gap-2" method="get" action="/search">
            <input
              type="search"
              name="q"
              placeholder="Search by song or artist"
              minLength={2}
              aria-label="Search songs"
              className="w-full rounded-md border border-zinc-300 px-3 py-2.5 text-sm"
            />
            <button
              type="submit"
              className="rounded-md bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800"
            >
              Search
            </button>
          </form>
        </section>

        <section className="mt-10">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">Recently added</h2>
            <Link
              href="/search"
              className="text-sm text-zinc-600 hover:text-zinc-900"
            >
              Browse all
            </Link>
          </div>

          {recent.length === 0 ? (
            <p className="mt-3 rounded-md border border-dashed border-zinc-300 bg-white px-4 py-8 text-center text-sm text-zinc-500">
              No songs published yet.{" "}
              <Link href="/upload" className="underline hover:text-zinc-800">
                Upload the first one
              </Link>
              .
            </p>
          ) : (
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {recent.map((song) => (
                <li key={song.id}>
                  <Link
                    href={`/songs/${song.id}`}
                    className="block h-full rounded-md border border-zinc-200 bg-white px-4 py-3 hover:border-zinc-300 hover:shadow-sm"
                  >
                    <p className="font-medium">{song.title}</p>
                    <p className="mt-0.5 text-sm text-zinc-600">
                      {song.artistDisplayName ?? "Unknown artist"}
                    </p>
                    {song.keySignature ? (
                      <p className="mt-2 inline-block rounded bg-emerald-50 px-2 py-0.5 font-mono text-xs text-emerald-800">
                        {song.keySignature}
                      </p>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-10 rounded-lg border border-zinc-200 bg-white p-6">
          <h2 className="text-lg font-semibold">Know a song we are missing?</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Send a chord sheet — a photo, a PDF or typed text. We tidy it up and
            credit you on the song page.
          </p>
          <Link
            href="/upload"
            className="mt-4 inline-block rounded-md bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-800"
          >
            Upload a song
          </Link>
        </section>
      </main>

      <footer className="border-t border-zinc-200 px-4 py-6">
        <div className="mx-auto flex max-w-2xl items-center justify-between text-sm text-zinc-500">
          <span>chordslanka.lk</span>
          <Link href="/admin/signin" className="hover:text-zinc-800">
            Staff sign in
          </Link>
        </div>
      </footer>
    </div>
  );
}
