import Link from "next/link";
import { SongSheet } from "@/components/song-sheet";
import type { SongLine } from "@/lib/song-content";

export type SongViewProps = {
  title: string;
  artistName: string | null;
  keySignature: string | null;
  beat?: string | null;
  tempoBpm?: number | null;
  capo?: number | null;
  contributorName: string | null;
  lines: SongLine[];
};

/** The public song page, kept apart from the data loading so it can be previewed. */
export function SongView({
  title,
  artistName,
  keySignature,
  beat,
  tempoBpm,
  capo,
  contributorName,
  lines,
}: SongViewProps) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-zinc-50 text-zinc-900 print:bg-white">
      <header className="border-b border-zinc-200 bg-white px-4 py-3 print:hidden">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <Link href="/" className="font-semibold tracking-tight">
            Chordslanka
          </Link>
          <Link href="/search" className="text-sm text-zinc-600 hover:text-zinc-900">
            Browse songs
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:py-12">
        <div className="border-l-4 border-rose-600 pl-4">
          <h1 className="font-lyric text-3xl font-semibold tracking-tight sm:text-4xl">
            {title}
          </h1>
          <p className="mt-2 font-lyric text-lg text-zinc-600">
            {artistName ?? "Unknown artist"}
          </p>
        </div>

        {lines.length === 0 ? (
          <p className="mt-8 rounded-xl border border-zinc-200 bg-white p-8 text-sm text-zinc-500">
            Chord sheet coming soon.
          </p>
        ) : (
          <SongSheet
            lines={lines}
            keySignature={keySignature}
            beat={beat ?? null}
            tempoBpm={tempoBpm ?? null}
            capo={capo ?? null}
          />
        )}

        {contributorName ? (
          <p className="mt-6 text-sm text-zinc-500">
            Contributed by <span className="text-zinc-700">{contributorName}</span>
          </p>
        ) : null}
      </main>
    </div>
  );
}
