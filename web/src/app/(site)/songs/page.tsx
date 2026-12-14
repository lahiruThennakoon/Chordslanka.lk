import type { Metadata } from "next";
import { getDb } from "@/db";
import { EmptyState, PageHeading } from "@/components/site/site-shell";
import { SongSearch } from "@/components/site/song-search";
import { LetterStrip, SongRows } from "@/components/site/song-list";
import {
  countSongsByLetter,
  LETTERS,
  listSongsByLetter,
} from "@/server/queries/catalog";

export const instant = false;

export const metadata: Metadata = {
  title: "All songs A–Z",
  description: "Every Sinhala song chord sheet on Chordslanka, by title.",
};

type PageProps = { searchParams: Promise<{ letter?: string }> };

export default async function SongsPage({ searchParams }: PageProps) {
  const { letter: rawLetter } = await searchParams;
  const db = getDb();
  const wanted = rawLetter === "other" ? "#" : (rawLetter?.toUpperCase() ?? "");
  const known = (LETTERS as readonly string[]).includes(wanted);
  // With a letter in the address both questions go out together; without one
  // the counts say which letter to open.
  const [counts, asked] = await Promise.all([
    countSongsByLetter(db),
    known ? listSongsByLetter(db, wanted) : null,
  ]);
  const letter = known ? wanted : (LETTERS.find((candidate) => (counts[candidate] ?? 0) > 0) ?? "A");
  const songs = asked ?? (await listSongsByLetter(db, letter));
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);

  return (
    <>
      <PageHeading
        eyebrow="Browse"
        title="All songs"
        lead={`${total} ${total === 1 ? "song" : "songs"}, by title.`}
      />
      <SongSearch>
        <LetterStrip
          letters={LETTERS}
          counts={counts}
          current={letter}
          hrefPrefix="/songs?letter="
        />
        <div className="mt-6">
          {songs.length === 0 ? (
            <EmptyState>No songs under {letter} yet.</EmptyState>
          ) : (
            <SongRows songs={songs} />
          )}
        </div>
      </SongSearch>
    </>
  );
}
