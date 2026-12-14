import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db";
import { SongView } from "@/components/song-view";
import { parseSongContent } from "@/lib/song-content";
import {
  getSongArtist,
  listMoreByArtist,
  listSimilarSongs,
} from "@/server/queries/catalog";
import { getPublishedSong } from "@/server/queries/public-song";

export const instant = false;

const SONG_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type PageProps = {
  params: Promise<{ id: string }>;
};

/** The title tag and the page both need the song; ask once. */
const loadSong = cache((id: string) => getPublishedSong(getDb(), id));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const song = await loadSong(id);
  if (!song) return {};

  const by = song.artistDisplayName ? ` by ${song.artistDisplayName}` : "";
  const key = song.keySignature ? ` Key of ${song.keySignature}.` : "";
  const title = `${song.title} chords${song.artistDisplayName ? ` – ${song.artistDisplayName}` : ""}`;
  const description = `Chords and lyrics for ${song.title}${by}.${key} Transpose, see the chord shapes and auto-scroll while you play.`;
  return {
    title,
    description,
    alternates: { canonical: `/songs/${song.id}` },
    openGraph: { title, description, type: "article", url: `/songs/${song.id}` },
  };
}

export default async function PublicSongPage({ params }: PageProps) {
  const { id } = await params;
  const db = getDb();
  // The song and its artist are asked for together: one trip to the database fewer.
  const [song, artist] = await Promise.all([
    loadSong(id),
    SONG_ID.test(id) ? getSongArtist(db, id) : null,
  ]);
  if (!song) {
    notFound();
  }

  const content = parseSongContent(song.contentJson);
  const artistId = artist?.id ?? null;
  const [moreByArtist, similar] = await Promise.all([
    artistId ? listMoreByArtist(db, artistId, song.id) : [],
    listSimilarSongs(db, song.id, song.chords),
  ]);
  // A song already listed under the artist need not appear twice.
  const listed = new Set(moreByArtist.map((other) => other.id));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "MusicRecording",
    name: song.title,
    url: `/songs/${song.id}`,
    inLanguage: "si",
    dateModified: song.updatedAt.toISOString(),
    ...(song.artistDisplayName
      ? { byArtist: { "@type": "MusicGroup", name: song.artistDisplayName } }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        // "<" is escaped so a title can never close the script element.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <SongView
        id={song.id}
        title={song.title}
        artistName={song.artistDisplayName}
        artistId={artistId}
        artistPhotoUrl={artist?.photoUrl ?? null}
        keySignature={song.keySignature}
        beat={song.beat}
        capo={song.capo}
        contributorName={song.contributorName}
        lines={content.lines}
        moreByArtist={moreByArtist}
        similar={similar.filter((other) => !listed.has(other.id))}
      />
    </>
  );
}
