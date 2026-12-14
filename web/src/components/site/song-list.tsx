import Link from "next/link";
import { soundingKeyOf } from "@/lib/capo";
import type { SongCard } from "@/server/queries/catalog";
import { Avatar, KeyBadge } from "./tiles";

function BeatTag({ beat }: { beat: string | null }) {
  if (!beat) return null;
  return (
    <span className="shrink-0 rounded-md border border-zinc-200 px-1.5 py-0.5 font-mono text-[11px] text-zinc-600">
      {beat}
    </span>
  );
}

/** Songs as cards, for a handful worth looking at. */
export function SongGrid({ songs }: { songs: SongCard[] }) {
  return (
    <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
      {songs.map((song) => (
        <li key={song.id}>
          <Link
            href={`/songs/${song.id}`}
            className="group flex h-full items-center gap-3.5 rounded-2xl border border-zinc-200 bg-white p-3.5 transition hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md hover:shadow-zinc-900/5"
          >
            <KeyBadge keySignature={soundingKeyOf(song.keySignature, song.capo)} size="lg" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-lyric font-semibold leading-snug group-hover:text-rose-700">
                {song.title}
              </span>
              <span className="mt-0.5 block truncate font-lyric text-sm text-zinc-600">
                {song.artistDisplayName ?? "Unknown artist"}
              </span>
            </span>
            <BeatTag beat={song.beat} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Songs as rows, for long lists; pass ranked to number them. */
export function SongRows<T extends SongCard>({
  songs,
  ranked = false,
  detail,
}: {
  songs: T[];
  ranked?: boolean;
  /** Extra text under a row, such as the lyric line a search matched. */
  detail?: (song: T) => React.ReactNode;
}) {
  return (
    <ol className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
      {songs.map((song, index) => (
        <li key={song.id}>
          <Link
            href={`/songs/${song.id}`}
            className="group flex items-center gap-3.5 px-3.5 py-2.5 hover:bg-zinc-50"
          >
            {ranked ? (
              <span
                className={`w-6 shrink-0 text-center font-mono text-sm font-bold tabular-nums ${
                  index < 3 ? "text-rose-700" : "text-zinc-400"
                }`}
              >
                {index + 1}
              </span>
            ) : null}
            <KeyBadge keySignature={soundingKeyOf(song.keySignature, song.capo)} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-lyric font-medium group-hover:text-rose-700">
                {song.title}
              </span>
              <span className="block truncate font-lyric text-sm text-zinc-600">
                {song.artistDisplayName ?? "Unknown artist"}
              </span>
              {detail ? detail(song) : null}
            </span>
            <BeatTag beat={song.beat} />
            <span aria-hidden className="text-zinc-300 transition group-hover:translate-x-0.5 group-hover:text-rose-700">
              ›
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

type ArtistItem = { id: string; name: string; songs: number; photoUrl?: string | null };

const songCount = (count: number) => `${count} ${count === 1 ? "song" : "songs"}`;

/** Artists as a row of faces, for the home page and search results. */
export function ArtistChips({ artists }: { artists: ArtistItem[] }) {
  return (
    <ul className="flex flex-wrap gap-2.5">
      {artists.map((artist) => (
        <li key={artist.id}>
          <Link
            href={`/artists/${artist.id}`}
            className="group flex items-center gap-2.5 rounded-full border border-zinc-200 bg-white py-1.5 pl-1.5 pr-4 transition hover:border-rose-300 hover:shadow-sm"
          >
            <Avatar name={artist.name} photoUrl={artist.photoUrl} size="sm" />
            <span className="font-lyric text-sm font-medium group-hover:text-rose-700">
              {artist.name}
            </span>
            <span className="text-xs tabular-nums text-zinc-500">{artist.songs}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Artists as cards, for the artist index. */
export function ArtistCards({ artists }: { artists: ArtistItem[] }) {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {artists.map((artist) => (
        <li key={artist.id}>
          <Link
            href={`/artists/${artist.id}`}
            className="group flex items-center gap-3 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 transition sm:gap-3.5 sm:rounded-2xl sm:p-3 hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md hover:shadow-zinc-900/5"
          >
            <Avatar name={artist.name} photoUrl={artist.photoUrl} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-lyric font-semibold group-hover:text-rose-700">
                {artist.name}
              </span>
              <span className="block text-xs text-zinc-600 sm:text-sm">{songCount(artist.songs)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** A–Z strip. Letters with nothing under them are shown but not linked. */
export function LetterStrip({
  letters,
  counts,
  hrefPrefix,
  current,
}: {
  letters: readonly string[];
  counts: Record<string, number>;
  /** The letter is appended to this, so the strip needs no function prop. */
  hrefPrefix: string;
  current?: string;
}) {
  return (
    <nav aria-label="By first letter" className="flex flex-wrap gap-1.5">
      {letters.map((letter) => {
        const total = counts[letter] ?? 0;
        const base =
          "flex h-10 min-w-10 items-center justify-center rounded-lg px-2 font-mono text-sm font-semibold";
        if (total === 0) {
          return (
            <span key={letter} className={`${base} text-zinc-300`}>
              {letter}
            </span>
          );
        }
        return (
          <Link
            key={letter}
            href={`${hrefPrefix}${letter === "#" ? "other" : letter}`}
            aria-current={current === letter ? "page" : undefined}
            title={`${total} under ${letter}`}
            className={`${base} ${
              current === letter
                ? "bg-accent text-onaccent shadow-sm"
                : "border border-zinc-200 bg-white text-zinc-800 hover:border-rose-300 hover:text-rose-700"
            }`}
          >
            {letter}
          </Link>
        );
      })}
    </nav>
  );
}

/** How many songs a long list shows at a time. */
export const SONGS_PER_PAGE = 100;

/** The page asked for in the address, kept within what exists. */
export function pageOf(raw: string | undefined, total: number): { page: number; pages: number } {
  const pages = Math.max(1, Math.ceil(total / SONGS_PER_PAGE));
  const asked = Number.parseInt(raw ?? "1", 10);
  return { page: Number.isFinite(asked) ? Math.min(pages, Math.max(1, asked)) : 1, pages };
}

/** Previous and next for a list too long for one page. `href` gives the address of a page. */
export function Pager({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  if (pages <= 1) return null;
  const linkClass =
    "flex h-11 items-center rounded-xl border border-zinc-200 bg-white px-4 text-sm font-semibold text-zinc-800 hover:border-rose-300 hover:text-rose-700";
  const offClass = "flex h-11 items-center rounded-xl border border-zinc-100 px-4 text-sm font-semibold text-zinc-300";
  return (
    <nav aria-label="Pages" className="mt-5 flex items-center justify-between gap-3">
      {page > 1 ? (
        <Link href={href(page - 1)} className={linkClass}>
          ‹ Previous
        </Link>
      ) : (
        <span className={offClass}>‹ Previous</span>
      )}
      <span className="text-sm text-zinc-600">
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} className={linkClass}>
          Next ›
        </Link>
      ) : (
        <span className={offClass}>Next ›</span>
      )}
    </nav>
  );
}
