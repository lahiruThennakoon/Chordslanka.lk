"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { searchSongsAction } from "@/app/(site)/song-search-actions";
import type { SongCard } from "@/server/queries/catalog";
import { SongRows } from "./song-list";

type Result = { query: string; songs: SongCard[]; more: boolean; failed: boolean };

/**
 * A search box over song titles and artists. With fewer than two letters typed
 * it shows its children (the A–Z list); otherwise the matching songs.
 */
export function SongSearch({ children }: { children: React.ReactNode }) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const latest = useRef("");

  const typed = query.trim();
  const searching = typed.length >= 2;

  useEffect(() => {
    latest.current = typed;
    if (typed.length < 2) return;
    // Wait for a pause in typing, and drop answers to anything but the latest query.
    const timer = setTimeout(() => {
      searchSongsAction(typed)
        .then((found) => {
          if (latest.current === typed) setResult({ query: typed, ...found, failed: false });
        })
        .catch(() => {
          if (latest.current === typed) setResult({ query: typed, songs: [], more: false, failed: true });
        });
    }, 250);
    return () => clearTimeout(timer);
  }, [typed]);

  const current = result && result.query === typed ? result : null;

  return (
    <div>
      <div className="relative mb-5 max-w-xl">
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
        >
          <circle cx="9" cy="9" r="6" />
          <path d="m13.5 13.5 4 4" strokeLinecap="round" />
        </svg>
        <label htmlFor="song-search" className="sr-only">
          Search songs
        </label>
        <input
          id="song-search"
          type="search"
          value={query}
          autoComplete="off"
          placeholder="Search songs by title or artist"
          onChange={(event) => setQuery(event.target.value)}
          className="h-11 w-full rounded-full border border-zinc-200 bg-white pl-10 pr-4 text-sm outline-none placeholder:text-zinc-400 focus:border-accent focus:ring-4 focus:ring-accent/25"
        />
      </div>

      {!searching ? (
        children
      ) : (
        <div aria-live="polite">
          {!current ? (
            <p className="text-sm text-zinc-600">Searching…</p>
          ) : current.failed ? (
            <p className="text-sm text-zinc-600">Could not search just now. Keep typing to try again.</p>
          ) : current.songs.length === 0 ? (
            <p className="text-sm text-zinc-600">
              No song title or artist matches “{typed}”.{" "}
              <Link href={`/search?q=${encodeURIComponent(typed)}`} className="font-medium text-rose-700 underline">
                Search the lyrics too
              </Link>
              .
            </p>
          ) : (
            <>
              <SongRows songs={current.songs} />
              {current.more ? (
                <p className="mt-3 text-sm text-zinc-600">
                  Showing the first {current.songs.length}. Type more to narrow it down, or{" "}
                  <Link href={`/search?q=${encodeURIComponent(typed)}`} className="font-medium text-rose-700 underline">
                    see every result
                  </Link>
                  .
                </p>
              ) : null}
            </>
          )}
        </div>
      )}
    </div>
  );
}
