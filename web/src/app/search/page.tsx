import Link from "next/link";
import { getDb } from "@/db";
import { searchPublishedSongs } from "@/server/queries/search-published-songs";

export const instant = false;

type PageProps = {
  searchParams: Promise<{ q?: string }>;
};

export default async function SearchPage({ searchParams }: PageProps) {
  const { q: rawQ } = await searchParams;
  const q = rawQ?.trim() ?? "";
  const tooShort = q.length > 0 && q.length < 2;
  const results =
    q.length >= 2 ? await searchPublishedSongs(getDb(), q) : [];

  return (
    <div className="min-h-full bg-zinc-50 text-zinc-900">
      <header className="border-b border-zinc-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <Link href="/" className="font-semibold tracking-tight">
            Chordslanka
          </Link>
          <Link href="/upload" className="text-sm text-zinc-600 hover:text-zinc-900">
            Upload
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-lg px-4 py-8">
        <h1 className="text-2xl font-semibold">Search songs</h1>
        <p className="mt-1 text-sm text-zinc-600">
          By title or artist — published songs only.
        </p>

        <form className="mt-6" method="get" action="/search">
          <label className="block text-sm font-medium">
            Search
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="e.g. song title or artist"
              minLength={2}
              className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
            />
          </label>
          <button
            type="submit"
            className="mt-3 w-full rounded-md bg-zinc-900 py-2 text-sm font-medium text-white hover:bg-zinc-800"
          >
            Search
          </button>
        </form>

        {tooShort ? (
          <p className="mt-6 text-sm text-amber-800">
            Enter at least 2 characters to search.
          </p>
        ) : null}

        {q.length >= 2 ? (
          <section className="mt-8">
            <h2 className="text-sm font-medium text-zinc-500">
              {results.length === 0
                ? "No published songs matched."
                : `${results.length} result${results.length === 1 ? "" : "s"}`}
            </h2>
            <ul className="mt-3 divide-y divide-zinc-200 rounded-md border border-zinc-200 bg-white">
              {results.map((song) => (
                <li key={song.id}>
                  <Link
                    href={`/songs/${song.id}`}
                    className="block px-4 py-3 hover:bg-zinc-50"
                  >
                    <p className="font-medium">{song.title}</p>
                    <p className="text-sm text-zinc-600">
                      {song.artistDisplayName ?? "Unknown artist"}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>
    </div>
  );
}