import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { extractionJobs, songs, submissions } from "@/db/schema";
import { emptySongContent, parseSongContent, type SongContent } from "@/lib/song-content";
import { buildSongIndex } from "@/lib/song-index";
import { linkSongArtist } from "./link-song-artist";
import { findPublishedDuplicate } from "./duplicate-warning";

export type ApproveResult =
  | { ok: true; songId: string }
  | { ok: false; error: "not_found" | "not_pending" }
  | {
      ok: false;
      error: "duplicate_warning";
      existingSongId: string;
      existingTitle: string;
    };

export async function approveSubmission(
  db: Db,
  submissionId: string,
  options: { ackDuplicate?: boolean } = {},
): Promise<ApproveResult> {
  const subRows = await db
    .select()
    .from(submissions)
    .where(eq(submissions.id, submissionId))
    .limit(1);
  const submission = subRows[0];
  if (!submission) return { ok: false, error: "not_found" };
  if (submission.status !== "pending") return { ok: false, error: "not_pending" };

  const duplicate = await findPublishedDuplicate(
    db,
    submission.title,
    submission.artistName,
  );
  if (duplicate && !options.ackDuplicate && !submission.duplicateWarningAck) {
    return {
      ok: false,
      error: "duplicate_warning",
      existingSongId: duplicate.id,
      existingTitle: duplicate.title,
    };
  }

  const songSource =
    submission.sourceBadge === "legacy" ? "legacy" : "public";

  let initialContent: SongContent = emptySongContent;
  const jobRows = await db
    .select({ resultPreview: extractionJobs.resultPreview })
    .from(extractionJobs)
    .where(eq(extractionJobs.submissionId, submissionId))
    .limit(1);
  const preview = jobRows[0]?.resultPreview;
  if (preview) {
    initialContent = parseSongContent(preview);
  }

  const [song] = await db
    .insert(songs)
    .values({
      title: submission.title,
      status: "published",
      source: songSource,
      contributorName: submission.contributorName,
      artistDisplayName: submission.artistName,
      contentJson: initialContent,
      ...buildSongIndex(initialContent, null),
    })
    .returning({ id: songs.id });

  await linkSongArtist(db, song.id, submission.artistName);

  await db
    .update(submissions)
    .set({
      status: "approved",
      songId: song.id,
      duplicateWarningAck:
        options.ackDuplicate === true || submission.duplicateWarningAck,
      updatedAt: new Date(),
    })
    .where(eq(submissions.id, submissionId));

  return { ok: true, songId: song.id };
}