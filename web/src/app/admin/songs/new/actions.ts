"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { CATALOG_TAG } from "@/server/queries/cached";
import { auth } from "@/auth";
import { getDb } from "@/db";
import type { SongContent } from "@/lib/song-content";
import type { SongDetailsInput } from "@/lib/song-details";
import { createSong } from "@/server/services/create-song";

export async function createTypedSongAction(input: {
  title: string;
  artistName: string;
  contributorName: string;
  details: SongDetailsInput;
  status: "draft" | "published";
  content: SongContent;
}) {
  const session = await auth();
  if (!session?.user?.email) {
    return { ok: false as const, error: "unauthorized" as const };
  }

  const result = await createSong(getDb(), {
    title: input.title,
    artistName: input.artistName,
    contributorName: input.contributorName,
    details: input.details,
    status: input.status,
    // createSong checks the shape, so a malformed request saves nothing.
    content: input.content,
  });

  if (result.ok) {
    revalidatePath("/admin/songs");
    // The home page and the lists are kept ready-made; this has them rebuilt.
    revalidateTag(CATALOG_TAG, "max");
    if (input.status === "published") revalidatePath(`/songs/${result.songId}`);
  }
  return result;
}
