import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { songs } from "@/db/schema";
import {
  parseSongContent,
  type SongContent,
  songContentSchema,
} from "@/lib/song-content";
import { buildSongIndex } from "@/lib/song-index";
import {
  parseSongDetails,
  type SongDetailsError,
  type SongDetailsInput,
} from "@/lib/song-details";

const editableStatuses = ["draft", "published", "hidden", "removed"] as const;
export type EditableSongStatus = (typeof editableStatuses)[number];

export type UpdateSongInput = {
  content: SongContent;
  status: EditableSongStatus;
  details?: SongDetailsInput;
};

export type UpdateSongResult =
  | { ok: true }
  | {
      ok: false;
      error: "not_found" | "invalid_content" | "invalid_status" | SongDetailsError;
    };

export async function updateSong(
  db: Db,
  songId: string,
  input: UpdateSongInput,
): Promise<UpdateSongResult> {
  if (!editableStatuses.includes(input.status)) {
    return { ok: false, error: "invalid_status" };
  }
  const contentCheck = songContentSchema.safeParse(input.content);
  if (!contentCheck.success) {
    return { ok: false, error: "invalid_content" };
  }

  const details = parseSongDetails(input.details ?? {});
  if (!details.ok) return details;

  const existing = await db
    .select({ id: songs.id })
    .from(songs)
    .where(eq(songs.id, songId))
    .limit(1);
  if (existing.length === 0) {
    return { ok: false, error: "not_found" };
  }

  await db
    .update(songs)
    .set({
      contentJson: parseSongContent(contentCheck.data),
      status: input.status,
      ...details.details,
      ...buildSongIndex(contentCheck.data, details.details.keySignature),
      updatedAt: new Date(),
    })
    .where(eq(songs.id, songId));

  return { ok: true };
}