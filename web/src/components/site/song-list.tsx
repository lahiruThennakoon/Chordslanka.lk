import Link from "next/link";
import type { SongCard } from "@/server/queries/catalog";

function Tags({ song }: { song: SongCard }) {
  if (!song.keySignature && !song.beat) return null;
  return (
    <span className="flex shrink-0 gap-1.5">
      {song.keySignature ? (
        <span className="rounded bg-rose-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-rose-700">
          {song.keySignature.replace(/ Major$/, "").replace(/ Minor$/, "m")}
        </span>
      ) : null}
      {song.beat ? (
        <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-600">
          {song.beat}
        </span>
      ) : null}
    </span>
  );
}

/** Songs as cards, for a handful worth looking at. */
export function SongGrid({ songs }: { songs: SongCard[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {songs.map((song) => (
        <li key={song.id}>
          <Link
            href={`/songs/${song.id}`}
            className="group flex h-full flex-col rounded-xl border border-zinc-200 bg-white px-4 py-3 transition hover:border-rose-300 hover:shadow-sm"
          >
            <span className="font-lyric font-semibold leading-snug group-hover:text-rose-700">
              {song.title}
            </span>
            <span className="mt-0.5 flex items-center justify-between gap-3 text-sm text-zinc-600">
              <span className="truncate font-lyric">
                {song.artistDisplayName ?? "Unknown artist"}
              </span>
              <Tags song={song} />
            </span>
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
    <ol className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 bg-white">
      {songs.map((song, index) => (
        <li key={song.id}>
          <Link
            href={`/songs/${song.id}`}
            className="group flex items-center gap-4 px-4 py-2.5 hover:bg-rose-50/50"
          >
            {ranked ? (
              <span className="w-6 shrink-0 text-right font-mono text-sm font-semibold tabular-nums text-zinc-400">
                {index + 1}
              </span>
            ) : null}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-lyric font-medium group-hover:text-rose-700">
                {song.title}
              </span>
              <span className="block truncate font-lyric text-sm text-zinc-600">
                {song.artistDisplayName ?? "Unknown artist"}
              </span>
              {detail ? detail(song) : null}
            </span>
            <Tags song={song} />
          </Link>
        </li>
      ))}
    </ol>
  );
}

export function ArtistChips({
  artists,
}: {
  artists: { id: string; name: string; songs: number }[];
}) {
  return (
    <ul className="flex flex-wrap gap-2">
      {artists.map((artist) => (
        <li key={artist.id}>
          <Link
            href={`/artists/${artist.id}`}
            className="flex items-center gap-2 rounded-full border border-zinc-200 bg-white py-1.5 pl-3.5 pr-2 text-sm hover:border-rose-300 hover:text-rose-700"
          >
            <span className="font-lyric font-medium">{artist.name}</span>
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs tabular-nums text-zinc-600">
              {artist.songs}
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
    <nav aria-label="By first letter" className="flex flex-wrap gap-1">
      {letters.map((letter) => {
        const total = counts[letter] ?? 0;
        const base =
          "flex h-9 min-w-9 items-center justify-center rounded-md px-2 font-mono text-sm font-semibold";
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
                ? "bg-rose-700 text-white"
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
