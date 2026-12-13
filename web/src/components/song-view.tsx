import Link from "next/link";
import { ChordSheet } from "@/components/chord-sheet";
import type { SongLine } from "@/lib/song-content";

export type SongViewProps = {
  title: string;
  artistName: string | null;
  keySignature: string | null;
  contributorName: string | null;
  lines: SongLine[];
};

/** Every distinct chord in the song, in the order it first appears. */
function chordsUsed(lines: SongLine[]): string[] {
  const seen = new Set<string>();
  for (const line of lines) {
    for (const token of (line.chords ?? "").split(/[\s|/]+/)) {
      if (/^[A-G][#b]?[A-Za-z0-9#+]*$/.test(token)) seen.add(token);
    }
  }
  return [...seen];
}

/** The public song page, kept apart from the data loading so it can be previewed. */
export function SongView({
  title,
  artistName,
  keySignature,
  contributorName,
  lines,
}: SongViewProps) {
  const chords = chordsUsed(lines);

  return (
    <div className="flex min-h-full flex-1 flex-col bg-zinc-50 text-zinc-900">
      <header className="border-b border-zinc-200 bg-white px-4 py-3">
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

        {keySignature || chords.length > 0 ? (
          <dl className="mt-6 flex flex-wrap items-start gap-x-8 gap-y-4 text-sm">
            {keySignature ? (
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">
                  Key
                </dt>
                <dd className="mt-1.5 font-semibold text-zinc-900">
                  {keySignature}
                </dd>
              </div>
            ) : null}
            {chords.length > 0 ? (
              <div className="min-w-0 flex-1">
                <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">
                  Chords in this song
                </dt>
                <dd className="mt-1.5 flex flex-wrap gap-1.5">
                  {chords.map((chord) => (
                    <span
                      key={chord}
                      className="rounded-md bg-white px-2 py-0.5 font-mono text-[13px] font-semibold text-rose-700 ring-1 ring-zinc-200"
                    >
                      {chord}
                    </span>
                  ))}
                </dd>
              </div>
            ) : null}
          </dl>
        ) : null}

        <article className="mt-8 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-8">
          {lines.length === 0 ? (
            <p className="text-sm text-zinc-500">Chord sheet coming soon.</p>
          ) : (
            <ChordSheet lines={lines} size="reading" />
          )}
        </article>

        {contributorName ? (
          <p className="mt-6 text-sm text-zinc-500">
            Contributed by <span className="text-zinc-700">{contributorName}</span>
          </p>
        ) : null}
      </main>
    </div>
  );
}
