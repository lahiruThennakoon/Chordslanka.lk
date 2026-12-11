import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db";

export const instant = false;
import {
  isChordOnlyPlaceholder,
  isDividerLine,
  parseSongContent,
} from "@/lib/song-content";
import { getPublishedSong } from "@/server/queries/public-song";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function PublicSongPage({ params }: PageProps) {
  const { id } = await params;
  const song = await getPublishedSong(getDb(), id);
  if (!song) {
    notFound();
  }

  const content = parseSongContent(song.contentJson);

  return (
    <div className="min-h-full bg-zinc-50 text-zinc-900">
      <header className="border-b border-zinc-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <Link href="/" className="font-semibold tracking-tight">
            Chordslanka
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-lg px-4 py-8">
        <h1 className="text-2xl font-semibold">{song.title}</h1>
        <p className="mt-1 text-sm text-zinc-600">
          {song.artistDisplayName ?? "Unknown artist"}
          {song.keySignature ? ` · Key: ${song.keySignature}` : ""}
        </p>
        {song.contributorName ? (
          <p className="mt-2 text-sm text-zinc-500">
            Contributed by {song.contributorName}
          </p>
        ) : null}
        {/* Chord offsets are column counts, so both rows need one monospace grid. */}
        <article className="mt-8 space-y-4 overflow-x-auto font-mono text-sm leading-relaxed">
          {content.lines.length === 0 ? (
            <p className="text-zinc-500 font-sans">Chord sheet coming soon.</p>
          ) : (
            content.lines.map((line, i) => {
              if (isDividerLine(line.lyric) && !line.chords?.trim()) {
                return <hr key={i} className="border-zinc-300" />;
              }
              const lyric = isChordOnlyPlaceholder(line.lyric) ? "" : line.lyric;
              return (
                <div key={i} className="w-max min-w-full">
                  {line.chords?.trim() ? (
                    <p className="whitespace-pre text-emerald-800">{line.chords}</p>
                  ) : null}
                  {lyric ? <p className="whitespace-pre">{lyric}</p> : null}
                </div>
              );
            })
          )}
        </article>
      </main>
    </div>
  );
}