"use client";

import { useEffect, useRef, useState } from "react";
import { toggleFavorite, useFavorites, type Favorite } from "@/lib/favorites";

const actionClass =
  "flex h-10 items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3.5 text-sm font-medium text-zinc-800 hover:border-rose-300 hover:text-rose-700";

function FavoriteButton({ song }: { song: Favorite }) {
  const saved = useFavorites().some((entry) => entry.id === song.id);
  return (
    <button
      type="button"
      onClick={() => toggleFavorite(song)}
      aria-pressed={saved}
      className={
        saved
          ? "flex h-10 items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 text-sm font-semibold text-rose-700 hover:bg-rose-100"
          : actionClass
      }
    >
      <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6">
        <path d="M10 16.5s-6-3.6-6-8.1A3.4 3.4 0 0 1 10 6.2a3.4 3.4 0 0 1 6 2.2c0 4.5-6 8.1-6 8.1Z" strokeLinejoin="round" />
      </svg>
      {saved ? "Saved" : "Save"}
    </button>
  );
}

function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // Closing the share sheet is not an error worth showing.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  };

  return (
    <button type="button" onClick={share} className={actionClass}>
      <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="5" cy="10" r="2" />
        <circle cx="14.5" cy="4.5" r="2" />
        <circle cx="14.5" cy="15.5" r="2" />
        <path d="m6.8 9 5.9-3.4M6.8 11l5.9 3.4" />
      </svg>
      <span aria-live="polite">{copied ? "Link copied" : "Share"}</span>
    </button>
  );
}

/** Save and share, beside the song title. */
export function SongActions({ song }: { song: Favorite }) {
  return (
    <div className="flex gap-2 print:hidden">
      <FavoriteButton song={song} />
      <ShareButton title={song.title} />
    </div>
  );
}

/** Counts one play per song per browser session. */
export function ViewPing({ songId }: { songId: string }) {
  useEffect(() => {
    const key = `chordslanka:viewed:${songId}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch {
      // Without session storage a reload counts again; that is acceptable.
    }
    void fetch(`/api/songs/${songId}/view`, { method: "POST", keepalive: true }).catch(() => {});
  }, [songId]);
  return null;
}
