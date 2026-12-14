"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { favoritesInList, useFavoriteCategories, useFavorites, type Favorite } from "@/lib/favorites";

/** A round arrow button to the song before or after this one. */
function Step({ song, href, direction }: { song?: Favorite; href: string; direction: "previous" | "next" }) {
  const label = direction === "previous" ? "Previous song" : "Next song";
  return (
    <Link
      href={song ? href : "#"}
      aria-disabled={!song}
      aria-label={song ? `${label}: ${song.title}` : label}
      title={song ? `${label}: ${song.title}` : undefined}
      tabIndex={song ? undefined : -1}
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-onaccent hover:bg-accent-strong aria-disabled:pointer-events-none aria-disabled:bg-white/10 aria-disabled:text-white/30"
    >
      <svg viewBox="0 0 20 20" width="22" height="22" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d={direction === "previous" ? "M12.5 4.5 7 10l5.5 5.5" : "M7.5 4.5 13 10l-5.5 5.5"} />
      </svg>
    </Link>
  );
}

function Bar({ songId }: { songId: string }) {
  const asked = useSearchParams().get("list");
  const router = useRouter();
  const favorites = useFavorites();
  const categories = useFavoriteCategories();

  // Opened from a list, the bar follows that list. Opened any other way, a
  // song that is filed in a category still gets its category's bar.
  const filedIn = favorites.find((song) => song.id === songId)?.categoryId;
  const list = asked ?? (filedIn && categories.some((category) => category.id === filedIn) ? filedIn : null);
  const found = list ? favoritesInList(favorites, categories, list) : null;
  const at = found ? found.songs.findIndex((song) => song.id === songId) : -1;
  if (!list || !found || at < 0) return null;

  const hrefOf = (id: string) => `/songs/${id}?list=${encodeURIComponent(list)}`;
  const previous = found.songs[at - 1];
  const next = found.songs[at + 1];

  return (
    <>
      {/* Keeps the end of the page clear of the bar. */}
      <div className="h-24 print:hidden" aria-hidden />
      <nav
        data-setlist-bar
        aria-label={`Songs in ${found.name}`}
        className="on-ink fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink text-onink print:hidden"
      >
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-3 py-2 sm:px-4">
          <Step song={previous} href={previous ? hrefOf(previous.id) : "#"} direction="previous" />
          <div className="min-w-0 flex-1">
            <p className="flex items-center justify-center gap-1.5 truncate text-xs opacity-80">
              <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M7 5h10M7 10h10M7 15h10M3 5h.01M3 10h.01M3 15h.01" />
              </svg>
              <Link href="/favorites" className="truncate font-semibold underline-offset-2 hover:underline">
                {found.name}
              </Link>
              <span className="shrink-0">
                · {at + 1} of {found.songs.length}
              </span>
            </p>
            <label htmlFor="setlist-song" className="sr-only">
              Jump to a song in {found.name}
            </label>
            <select
              id="setlist-song"
              value={songId}
              onChange={(event) => router.push(hrefOf(event.target.value))}
              className="mx-auto mt-1 block h-9 w-full max-w-md truncate rounded-lg border border-white/20 bg-white/5 px-2 font-lyric text-sm"
            >
              {found.songs.map((song, index) => (
                <option key={song.id} value={song.id} className="text-black">
                  {index + 1}. {song.title}
                </option>
              ))}
            </select>
          </div>
          <Step song={next} href={next ? hrefOf(next.id) : "#"} direction="next" />
        </div>
      </nav>
    </>
  );
}

/**
 * On a song that belongs to a favourites category, a bar with arrows to the
 * songs before and after it and a list of the whole category, so the next
 * song is one tap away with nothing to type.
 */
export function SetlistBar({ songId }: { songId: string }) {
  return (
    <Suspense fallback={null}>
      <Bar songId={songId} />
    </Suspense>
  );
}
