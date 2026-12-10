import { and, eq } from "drizzle-orm";
import type { Db } from "@/db";
import {
  extractionJobs,
  persons,
  songPersons,
  songs,
  submissions,
} from "@/db/schema";
import { emptySongContent, parseSongContent, type SongContent } from "@/lib/song-content";
import { normalizeName } from "@/lib/normalize-name";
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
  if (submission.sourceBadge === "legacy") {
    const jobRows = await db
      .select({ resultPreview: extractionJobs.resultPreview })
      .from(extractionJobs)
      .where(eq(extractionJobs.submissionId, submissionId))
      .limit(1);
    const preview = jobRows[0]?.resultPreview;
    if (preview) {
      initialContent = parseSongContent(preview);
    }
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
    })
    .returning({ id: songs.id });

  const normalized = normalizeName(submission.artistName);
  const existingArtistRows = await db
    .select()
    .from(persons)
    .where(
      and(eq(persons.normalizedName, normalized), eq(persons.role, "artist")),
    )
    .limit(1);
  const existingArtist = existingArtistRows[0];

  let personId: string;
  if (!existingArtist) {
    const [created] = await db
      .insert(persons)
      .values({
        displayName: submission.artistName.trim(),
        normalizedName: normalized,
        role: "artist",
        songCount: 1,
      })
      .returning({ id: persons.id });
    personId = created.id;
  } else {
    await db
      .update(persons)
      .set({ songCount: existingArtist.songCount + 1 })
      .where(eq(persons.id, existingArtist.id));
    personId = existingArtist.id;
  }

  await db.insert(songPersons).values({
    songId: song.id,
    personId,
    role: "artist",
  });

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