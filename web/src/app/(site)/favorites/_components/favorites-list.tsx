"use client";

import Link from "next/link";
import { toggleFavorite, useFavorites } from "@/lib/favorites";
import { useMember } from "@/lib/member";

/** Where the list is kept, and for a guest how to keep it everywhere. */
function Where() {
  const member = useMember();
  if (member.status === "unknown") return null;
  return member.status === "member" ? (
    <p className="mb-4 text-sm text-zinc-600">
      Saved to your account, {member.name.split(" ")[0]}. They follow you wherever you sign in.
    </p>
  ) : (
    <p className="mb-4 rounded-xl border border-dashed border-zinc-300 px-4 py-3 text-sm text-zinc-600">
      These are kept in this browser only.{" "}
      <Link href="/signin?next=/favorites" className="font-semibold text-rose-700 underline">
        Sign in
      </Link>{" "}
      to keep them on every device.
    </p>
  );
}

export function FavoritesList() {
  const favorites = useFavorites();

  if (favorites.length === 0) {
    return (
      <>
      <Where />
      <p className="rounded-2xl border border-dashed border-zinc-300 bg-white px-4 py-12 text-center text-sm text-zinc-500">
        Nothing saved yet. Open a song and press Save to keep it here.{" "}
        <Link href="/top" className="font-medium text-rose-700 underline">
          See what others are playing
        </Link>
        .
      </p>
      </>
    );
  }

  return (
    <>
    <Where />
    <ul className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
      {favorites.map((song) => (
        <li key={song.id} className="flex items-center gap-3 px-4 py-2.5">
          <Link href={`/songs/${song.id}`} className="group min-w-0 flex-1">
            <span className="block truncate font-lyric font-medium group-hover:text-rose-700">
              {song.title}
            </span>
            <span className="block truncate font-lyric text-sm text-zinc-600">
              {song.artist ?? "Unknown artist"}
            </span>
          </Link>
          <button
            type="button"
            onClick={() => toggleFavorite(song)}
            className="rounded-md px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          >
            Remove<span className="sr-only"> {song.title}</span>
          </button>
        </li>
      ))}
    </ul>
    </>
  );
}
