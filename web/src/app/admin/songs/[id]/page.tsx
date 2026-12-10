import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";

export const instant = false;
import { getDb } from "@/db";
import { parseSongContent } from "@/lib/song-content";
import { getSongForAdmin } from "@/server/queries/admin-song";
import type { EditableSongStatus } from "@/server/services/update-song";
import { SongEditorForm } from "./_components/song-editor-form";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminSongEditorPage({ params }: PageProps) {
  const session = await auth();
  if (!session?.user) {
    redirect("/admin/signin");
  }

  const { id } = await params;
  const song = await getSongForAdmin(getDb(), id);
  if (!song) {
    notFound();
  }

  const status = song.status as EditableSongStatus;

  return (
    <SongEditorForm
      songId={song.id}
      title={song.title}
      artistDisplayName={song.artistDisplayName}
      contributorName={song.contributorName}
      initialContent={parseSongContent(song.contentJson)}
      initialStatus={status}
      initialKey={song.keySignature}
    />
  );
}