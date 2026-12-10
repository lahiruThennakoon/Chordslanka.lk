"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { getDb } from "@/db";
import {
  type EditableSongStatus,
  updateSong,
} from "@/server/services/update-song";
import { type SongContent, songContentSchema } from "@/lib/song-content";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.email) {
    return { session: null };
  }
  return { session };
}

export async function saveSongEditorAction(
  songId: string,
  input: { content: SongContent; status: EditableSongStatus; keySignature?: string },
) {
  const { session } = await requireAdmin();
  if (!session) return { ok: false as const, error: "unauthorized" as const };

  if (!songContentSchema.safeParse(input.content).success) {
    return { ok: false as const, error: "invalid_content" as const };
  }

  const result = await updateSong(getDb(), songId, input);
  if (result.ok) {
    revalidatePath(`/admin/songs/${songId}`);
    revalidatePath(`/songs/${songId}`);
    return { ok: true as const };
  }
  return result;
}