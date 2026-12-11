import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db";

export const instant = false;
import { alignChordsToLyric } from "@/lib/chord-alignment";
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
        <article className="mt-8 space-y-4 overflow-x-auto text-sm leading-relaxed">
          {content.lines.length === 0 ? (
            <p className="text-zinc-500">Chord sheet coming soon.</p>
          ) : (
            content.lines.map((line, i) => {
              if (isDividerLine(line.lyric) && !line.chords?.trim()) {
                return <hr key={i} className="border-zinc-300" />;
              }
              const chords = line.chords ?? "";
              const lyric = isChordOnlyPlaceholder(line.lyric) ? "" : line.lyric;

              // Chord-only rows have no lyric to anchor to, so the stored
              // column spacing is all that positions them.
              if (!lyric) {
                return chords.trim() ? (
                  <p
                    key={i}
                    className="w-max min-w-full whitespace-pre font-mono text-emerald-800"
                  >
                    {chords}
                  </p>
                ) : null;
              }

              if (!chords.trim()) {
                return (
                  <p key={i} className="whitespace-pre-wrap">
                    {lyric}
                  </p>
                );
              }

              return (
                <div key={i} className="flex w-max min-w-full">
                  {alignChordsToLyric(chords, lyric).map((segment, j) => (
                    <span key={j} className="flex flex-col">
                      <span
                        className={`whitespace-pre font-mono text-emerald-800 ${
                          segment.chord ? "pr-3" : ""
                        }`}
                      >
                        {segment.chord}
                      </span>
                      <span className="whitespace-pre">{segment.text}</span>
                    </span>
                  ))}
                </div>
              );
            })
          )}
        </article>
      </main>
    </div>
  );
}