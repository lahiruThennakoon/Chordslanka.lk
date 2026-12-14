"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { CATALOG_TAG } from "@/server/queries/cached";
import { auth } from "@/auth";
import { getDb } from "@/db";
import {
  type EditableSongStatus,
  updateSong,
} from "@/server/services/update-song";
import { extractionJobs } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  parseSongContent,
  type SongContent,
  songContentSchema,
} from "@/lib/song-content";
import { parseMonospaceChordSheet } from "@/lib/legacy-extraction/parse-monospace-chord-sheet";
import { normalizeExtractedContent } from "@/lib/legacy-extraction/parse-extraction-response";
import type { SongDetailsInput } from "@/lib/song-details";
import { runExtractionForSubmission } from "@/server/services/run-extraction-job";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.email) {
    return { session: null };
  }
  return { session };
}

export async function saveSongEditorAction(
  songId: string,
  input: { content: SongContent; status: EditableSongStatus; details?: SongDetailsInput },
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
    // The home page and the lists are kept ready-made; this has them rebuilt.
    revalidateTag(CATALOG_TAG, "max");
    return { ok: true as const };
  }
  return result;
}

export async function runSongAiExtractionAction(songId: string) {
  const { session } = await requireAdmin();
  if (!session) return { ok: false as const, error: "unauthorized" as const };

  const db = getDb();
  const { getSongSourceExtraction } = await import(
    "@/server/queries/song-source-extraction"
  );
  const source = await getSongSourceExtraction(db, songId);
  if (!source) {
    return { ok: false as const, error: "no_source_file" as const };
  }

  const result = await runExtractionForSubmission(db, source.submissionId);
  revalidatePath(`/admin/songs/${songId}`);

  if (!result.ok) {
    return {
      ok: false as const,
      error: "extraction_failed" as const,
      message: result.error,
      status: result.status,
    };
  }

  return {
    ok: true as const,
    lineCount: result.content.lines.length,
    note: result.note,
    content: result.content,
    transcript: result.transcript,
    ocrMeta: result.note,
  };
}

export async function applyOcrTranscriptParseAction(
  songId: string,
  transcript: string,
) {
  const { session } = await requireAdmin();
  if (!session) return { ok: false as const, error: "unauthorized" as const };

  const trimmed = transcript.trim();
  if (!trimmed) {
    return { ok: false as const, error: "empty_transcript" as const };
  }

  const db = getDb();
  const { getSongSourceExtraction } = await import(
    "@/server/queries/song-source-extraction"
  );
  const source = await getSongSourceExtraction(db, songId);
  if (!source) {
    return { ok: false as const, error: "no_source_file" as const };
  }

  const content = normalizeExtractedContent(parseMonospaceChordSheet(trimmed));

  await db
    .update(extractionJobs)
    .set({
      ocrTranscript: trimmed,
      resultPreview: content,
      updatedAt: new Date(),
    })
    .where(eq(extractionJobs.submissionId, source.submissionId));

  revalidatePath(`/admin/songs/${songId}`);

  if (content.lines.length === 0) {
    return { ok: false as const, error: "no_lines_parsed" as const };
  }

  return { ok: true as const, content };
}

export async function loadSongExtractionPreviewAction(songId: string) {
  const { session } = await requireAdmin();
  if (!session) return { ok: false as const, error: "unauthorized" as const };

  const db = getDb();
  const { getSongSourceExtraction } = await import(
    "@/server/queries/song-source-extraction"
  );
  const source = await getSongSourceExtraction(db, songId);
  if (!source) {
    return { ok: false as const, error: "no_source_file" as const };
  }

  const [job] = await db
    .select({
      resultPreview: extractionJobs.resultPreview,
      lastError: extractionJobs.lastError,
      status: extractionJobs.status,
    })
    .from(extractionJobs)
    .where(eq(extractionJobs.submissionId, source.submissionId))
    .limit(1);

  if (!job?.resultPreview) {
    return { ok: false as const, error: "no_preview" as const };
  }

  return {
    ok: true as const,
    content: parseSongContent(job.resultPreview),
    note: job.lastError,
    status: job.status,
  };
}