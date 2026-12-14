"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { favoritesInList, useFavoriteCategories, useFavorites } from "@/lib/favorites";

const stepClass =
  "flex h-11 shrink-0 items-center gap-1 rounded-lg px-3 text-sm font-semibold hover:bg-white/10 aria-disabled:pointer-events-none aria-disabled:opacity-40";

function Bar({ songId }: { songId: string }) {
  const list = useSearchParams().get("list");
  const router = useRouter();
  const favorites = useFavorites();
  const categories = useFavoriteCategories();

  const found = list ? favoritesInList(favorites, categories, list) : null;
  const at = found ? found.songs.findIndex((song) => song.id === songId) : -1;
  if (!list || !found || at < 0) return null;

  const hrefOf = (id: string) => `/songs/${id}?list=${encodeURIComponent(list)}`;
  const previous = found.songs[at - 1];
  const next = found.songs[at + 1];

  return (
    <>
      {/* Keeps the end of the page clear of the bar. */}
      <div className="h-20 print:hidden" aria-hidden />
      <nav
        data-setlist-bar
        aria-label={`Songs in ${found.name}`}
        className="on-ink fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink text-onink print:hidden"
      >
        <div className="mx-auto flex max-w-5xl items-center gap-1 px-2 py-2 sm:px-4">
          <Link
            href={previous ? hrefOf(previous.id) : "#"}
            aria-disabled={!previous}
            tabIndex={previous ? undefined : -1}
            className={stepClass}
          >
            <span aria-hidden>‹</span> Prev
          </Link>
          <div className="min-w-0 flex-1 text-center">
            <p className="truncate text-xs opacity-70">
              <Link href="/favorites" className="underline-offset-2 hover:underline">
                {found.name}
              </Link>{" "}
              · {at + 1} of {found.songs.length}
            </p>
            <label htmlFor="setlist-song" className="sr-only">
              Jump to a song in {found.name}
            </label>
            <select
              id="setlist-song"
              value={songId}
              onChange={(event) => router.push(hrefOf(event.target.value))}
              className="mt-0.5 h-8 w-full max-w-sm truncate rounded-md border border-white/20 bg-transparent px-2 font-lyric text-sm"
            >
              {found.songs.map((song, index) => (
                <option key={song.id} value={song.id} className="text-black">
                  {index + 1}. {song.title}
                </option>
              ))}
            </select>
          </div>
          <Link
            href={next ? hrefOf(next.id) : "#"}
            aria-disabled={!next}
            tabIndex={next ? undefined : -1}
            className={stepClass}
          >
            Next <span aria-hidden>›</span>
          </Link>
        </div>
      </nav>
    </>
  );
}

/**
 * When a song is opened from a favourites category, a bar to step through
 * the rest of that category without going back to the list.
 */
export function SetlistBar({ songId }: { songId: string }) {
  return (
    <Suspense fallback={null}>
      <Bar songId={songId} />
    </Suspense>
  );
}
