import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { getDb } from "@/db";

export const instant = false;
/** PDF OCR + Tesseract can exceed default serverless limits. */
export const maxDuration = 120;
import { parseSongContent } from "@/lib/song-content";
import { getSongForAdmin } from "@/server/queries/admin-song";
import { getSongSourceExtraction } from "@/server/queries/song-source-extraction";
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
  const sourceExtraction = await getSongSourceExtraction(getDb(), id);

  return (
    <SongEditorForm
      songId={song.id}
      title={song.title}
      artistDisplayName={song.artistDisplayName}
      contributorName={song.contributorName}
      initialContent={parseSongContent(song.contentJson)}
      initialStatus={status}
      initialDetails={{
        keySignature: song.keySignature ?? "",
        beat: song.beat ?? "",
        tempoBpm: song.tempoBpm?.toString() ?? "",
        capo: song.capo?.toString() ?? "",
      }}
      sourceExtraction={
        sourceExtraction
          ? {
              submissionId: sourceExtraction.submissionId,
              originalFilename: sourceExtraction.originalFilename,
              mimeType: sourceExtraction.mimeType,
              jobStatus: sourceExtraction.jobStatus,
              jobError: sourceExtraction.jobError,
              previewLineCount: sourceExtraction.previewLineCount,
              supportsVision: sourceExtraction.supportsVision,
              isPdf: sourceExtraction.isPdf,
              ocrTranscript: sourceExtraction.ocrTranscript,
            }
          : null
      }
    />
  );
}