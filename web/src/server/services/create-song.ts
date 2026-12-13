import type { Db } from "@/db";
import { songs } from "@/db/schema";
import { type SongContent, songContentSchema } from "@/lib/song-content";
import {
  parseSongDetails,
  type SongDetailsError,
  type SongDetailsInput,
} from "@/lib/song-details";
import { buildSongIndex } from "@/lib/song-index";
import { linkSongArtist } from "./link-song-artist";

export type CreateSongInput = {
  title: string;
  artistName: string;
  contributorName?: string | null;
  details?: SongDetailsInput;
  status: "draft" | "published";
  content: SongContent;
};

export type CreateSongResult =
  | { ok: true; songId: string }
  | {
      ok: false;
      error:
        | "missing_title"
        | "missing_artist"
        | "invalid_content"
        | "empty_content"
        | SongDetailsError;
    };

/** Create a song from a sheet an admin typed, with no upload behind it. */
export async function createSong(
  db: Db,
  input: CreateSongInput,
): Promise<CreateSongResult> {
  const title = input.title.trim();
  const artistName = input.artistName.trim();
  if (!title) return { ok: false, error: "missing_title" };
  if (!artistName) return { ok: false, error: "missing_artist" };

  const content = songContentSchema.safeParse(input.content);
  if (!content.success) return { ok: false, error: "invalid_content" };
  if (content.data.lines.length === 0) return { ok: false, error: "empty_content" };

  const details = parseSongDetails(input.details ?? {});
  if (!details.ok) return details;

  const [song] = await db
    .insert(songs)
    .values({
      title,
      status: input.status === "published" ? "published" : "draft",
      // The enum has no value for admin-typed songs; they belong with the site's own sheets.
      source: "legacy",
      contributorName: input.contributorName?.trim() || null,
      artistDisplayName: artistName,
      contentJson: content.data,
      ...details.details,
      ...buildSongIndex(content.data, details.details.keySignature),
    })
    .returning({ id: songs.id });

  await linkSongArtist(db, song.id, artistName);
  return { ok: true, songId: song.id };
}
