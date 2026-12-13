"use client";

import { useRef, useState } from "react";
import { listArtistsAction } from "@/app/(site)/artist-actions";
import { matchArtists, type ArtistEntry } from "@/lib/artist-match";
import { ArtistChips } from "./song-list";

const MAX_SHOWN = 30;

/**
 * A search box over artist names. With nothing typed it shows its children
 * (the usual artist list); while typing it shows the matching artists instead.
 * The full list is passed in, or fetched once when the box is first used.
 */
export function ArtistSearch({
  artists: preloaded,
  children,
}: {
  artists?: ArtistEntry[];
  children: React.ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [loaded, setLoaded] = useState<ArtistEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const loading = useRef(false);

  const artists = preloaded ?? loaded;

  function load() {
    if (artists || loading.current) return;
    loading.current = true;
    setFailed(false);
    listArtistsAction()
      .then(setLoaded)
      .catch(() => setFailed(true))
      .finally(() => {
        loading.current = false;
      });
  }

  const typed = query.trim();
  const matches = artists && typed ? matchArtists(artists, typed, MAX_SHOWN + 1) : [];
  const shown = matches.slice(0, MAX_SHOWN);

  return (
    <div>
      <div className="relative mb-4 max-w-md">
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
        <label htmlFor="artist-search" className="sr-only">
          Search artists
        </label>
        <input
          id="artist-search"
          type="search"
          value={query}
          autoComplete="off"
          placeholder="Search artists by name"
          onFocus={load}
          onChange={(event) => {
            setQuery(event.target.value);
            load();
          }}
          className="h-11 w-full rounded-full border border-zinc-200 bg-white pl-10 pr-4 text-sm outline-none placeholder:text-zinc-400 focus:border-accent focus:ring-4 focus:ring-accent/25"
        />
      </div>

      {!typed ? (
        children
      ) : (
        <div aria-live="polite">
          {!artists ? (
            <p className="text-sm text-zinc-600">
              {failed ? "Could not load the artists. Keep typing to try again." : "Searching…"}
            </p>
          ) : shown.length === 0 ? (
            <p className="text-sm text-zinc-600">No artist matches “{typed}”.</p>
          ) : (
            <>
              <ArtistChips artists={shown} />
              {matches.length > MAX_SHOWN ? (
                <p className="mt-3 text-sm text-zinc-600">
                  Showing the first {MAX_SHOWN}. Type more to narrow it down.
                </p>
              ) : null}
            </>
          )}
        </div>
      )}
    </div>
  );
}
