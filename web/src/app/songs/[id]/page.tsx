import { notFound } from "next/navigation";
import { getDb } from "@/db";

export const instant = false;
import { SongView } from "@/components/song-view";
import { parseSongContent } from "@/lib/song-content";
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
    <SongView
      title={song.title}
      artistName={song.artistDisplayName}
      keySignature={song.keySignature}
      beat={song.beat}
      tempoBpm={song.tempoBpm}
      capo={song.capo}
      contributorName={song.contributorName}
      lines={content.lines}
    />
  );
}
