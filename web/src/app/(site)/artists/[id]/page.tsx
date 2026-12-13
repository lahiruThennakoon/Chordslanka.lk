import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { EmptyState, PageHeading, SectionHeading } from "@/components/site/site-shell";
import { SongGrid, SongRows } from "@/components/site/song-list";
import { getArtist, listSongsByArtist } from "@/server/queries/catalog";

export const instant = false;

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const artist = await getArtist(getDb(), id);
  if (!artist) return {};
  return {
    title: `${artist.name} chords and lyrics`,
    description: `Chord sheets for songs by ${artist.name}, with transposing and chord shapes.`,
    alternates: { canonical: `/artists/${artist.id}` },
  };
}

export default async function ArtistPage({ params }: PageProps) {
  const { id } = await params;
  const db = getDb();
  const artist = await getArtist(db, id);
  if (!artist) notFound();

  const songs = await listSongsByArtist(db, artist.id);
  const popular = songs
    .filter((song) => song.views > 0)
    .sort((a, b) => b.views - a.views)
    .slice(0, 6);

  return (
    <>
      <p className="mb-3 text-sm text-zinc-500">
        <Link href="/artists" className="hover:text-rose-700">
          Artists
        </Link>{" "}
        <span aria-hidden>/</span> {artist.name}
      </p>
      <PageHeading
        title={artist.name}
        lead={`${songs.length} ${songs.length === 1 ? "song" : "songs"} with chords.`}
      />
      {songs.length === 0 ? (
        <EmptyState>No published songs for this artist yet.</EmptyState>
      ) : (
        <div className="space-y-10">
          {popular.length > 1 ? (
            <section>
              <SectionHeading title="Most played" />
              <SongGrid songs={popular} />
            </section>
          ) : null}
          <section>
            <SectionHeading title={`All songs (${songs.length})`} />
            <SongRows songs={songs} />
          </section>
        </div>
      )}
      <p className="mt-10 text-sm text-zinc-600">
        Missing a song by {artist.name}?{" "}
        <Link
          href={`/request?artist=${encodeURIComponent(artist.name)}`}
          className="font-medium text-rose-700 underline"
        >
          Request it
        </Link>
        .
      </p>
    </>
  );
}
