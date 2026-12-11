import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { requireAdminSession } from "@/lib/admin-api";
import { getSongSourceExtraction } from "@/server/queries/song-source-extraction";
import { runExtractionForSubmission } from "@/server/services/run-extraction-job";

type RouteContext = { params: Promise<{ id: string }> };

export const maxDuration = 300;

export async function POST(_request: Request, context: RouteContext) {
  const { response } = await requireAdminSession();
  if (response) return response;

  const { id: songId } = await context.params;
  const db = getDb();
  const source = await getSongSourceExtraction(db, songId);
  if (!source) {
    return NextResponse.json(
      { ok: false, error: "no_source_file" as const },
      { status: 404 },
    );
  }

  const result = await runExtractionForSubmission(db, source.submissionId);
  revalidatePath(`/admin/songs/${songId}`);

  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false as const,
        error: "extraction_failed" as const,
        message: result.error,
        status: result.status,
      },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true as const,
    lineCount: result.content.lines.length,
    note: result.note,
    ocrMeta: result.note,
    transcript: result.transcript,
    content: result.content,
  });
}