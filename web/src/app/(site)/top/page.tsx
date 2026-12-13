import type { Metadata } from "next";
import { getDb } from "@/db";
import { EmptyState, PageHeading, SectionHeading } from "@/components/site/site-shell";
import { ArtistChips, SongRows } from "@/components/site/song-list";
import { listTopArtists, listTopSongs } from "@/server/queries/catalog";

export const instant = false;

export const metadata: Metadata = {
  title: "Most played this week",
  description: "The Sinhala song chords people opened most over the last seven days.",
};

export default async function TopPage() {
  const db = getDb();
  const [songs, artists] = await Promise.all([
    listTopSongs(db, { limit: 50 }),
    listTopArtists(db, { limit: 12 }),
  ]);

  return (
    <>
      <PageHeading
        eyebrow="Charts"
        title="Most played this week"
        lead="Ranked by how often each sheet was opened over the last seven days."
      />
      {songs.length === 0 ? (
        <EmptyState>No songs yet.</EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <SongRows songs={songs} ranked />
          <section>
            <SectionHeading title="Artists this week" href="/artists" linkLabel="All artists" />
            <ArtistChips artists={artists} />
          </section>
        </div>
      )}
    </>
  );
}
