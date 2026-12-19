import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db";
import { EmptyState, SectionHeading } from "@/components/site/site-shell";
import { Avatar } from "@/components/site/tiles";
import { AdSlot } from "@/components/site/ad-slot";
import { SongGrid, SongRows } from "@/components/site/song-list";
import { getArtist, listSongsByArtist } from "@/server/queries/catalog";

export const instant = false;

type PageProps = { params: Promise<{ id: string }> };

const ARTIST_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** The title tag and the page both need the artist; ask once. */
const loadArtist = cache((id: string) => getArtist(getDb(), id));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const artist = await loadArtist(id);
  if (!artist) return {};
  return {
    title: `${artist.name} chords and lyrics`,
    description: `Chord sheets for songs by ${artist.name}, with transposing and chord shapes.`,
    alternates: { canonical: `/artists/${artist.id}` },
  };
}

export default async function ArtistPage({ params }: PageProps) {
  const { id } = await params;
  if (!ARTIST_ID.test(id)) notFound();
  const [artist, songs] = await Promise.all([loadArtist(id), listSongsByArtist(getDb(), id)]);
  if (!artist) notFound();

  const plays = songs.reduce((sum, song) => sum + song.views, 0);
  const popular = songs
    .filter((song) => song.views > 0)
    .sort((a, b) => b.views - a.views)
    .slice(0, 6);

  return (
    <>
      <div className="mb-10 flex flex-wrap items-center gap-5 rounded-3xl border border-zinc-200 bg-white p-6 sm:gap-7 sm:p-8">
        <Avatar name={artist.name} photoUrl={artist.photoUrl} size="xl" />
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-rose-700">
            <Link href="/artists" className="hover:underline">
              Artists
            </Link>
          </p>
          <h1 className="mt-1.5 font-lyric text-3xl font-semibold tracking-tight sm:text-4xl">
            {artist.name}
          </h1>
          <p className="mt-2 text-zinc-600">
            {songs.length} {songs.length === 1 ? "song" : "songs"} with chords
            {plays > 0 ? ` · ${plays.toLocaleString("en")} ${plays === 1 ? "play" : "plays"}` : ""}
          </p>
          {artist.photoUrl && artist.photoCredit ? (
            <p className="mt-2 text-xs text-zinc-500">
              Photo:{" "}
              {artist.photoSourceUrl ? (
                <a href={artist.photoSourceUrl} rel="noopener noreferrer" target="_blank" className="underline">
                  {artist.photoCredit}
                </a>
              ) : (
                artist.photoCredit
              )}
              {artist.photoUrl.includes("wikimedia.org") ? ", via Wikimedia Commons" : null}
            </p>
          ) : null}
        </div>
      </div>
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
      <AdSlot place="list" />
    </>
  );
}
