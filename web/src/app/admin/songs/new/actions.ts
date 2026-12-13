"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { getDb } from "@/db";
import { parseTypedChordSheet } from "@/lib/typed-chord-sheet";
import { createSong } from "@/server/services/create-song";

export async function createTypedSongAction(input: {
  title: string;
  artistName: string;
  contributorName: string;
  keySignature: string;
  status: "draft" | "published";
  sheet: string;
}) {
  const session = await auth();
  if (!session?.user?.email) {
    return { ok: false as const, error: "unauthorized" as const };
  }

  const result = await createSong(getDb(), {
    title: input.title,
    artistName: input.artistName,
    contributorName: input.contributorName,
    keySignature: input.keySignature,
    status: input.status,
    // Parsed again here so what is saved never depends on the browser.
    content: parseTypedChordSheet(input.sheet),
  });

  if (result.ok) {
    revalidatePath("/admin/songs");
    if (input.status === "published") revalidatePath(`/songs/${result.songId}`);
  }
  return result;
}
