import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { requireAdminSession } from "@/lib/admin-api";
import { getBlobStore } from "@/lib/storage";
import { createLegacySubmission } from "@/server/services/create-legacy-submission";
import { scheduleExtraction } from "@/server/services/schedule-extraction";
import { parseLegacyFilename } from "@/lib/legacy-import";
import { safeUploadName, sniffUpload } from "@/lib/upload/file-type";
import {
  MAX_UPLOAD_BYTES,
  legacyUploadFieldsSchema,
} from "@/server/upload/schema";

/** The response returns at once, but OCR runs on after() within this budget. */
export const maxDuration = 300;

export async function POST(request: Request) {
  const { response } = await requireAdminSession();
  if (response) return response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "invalid_form" }, { status: 400 });
  }

  const fields = legacyUploadFieldsSchema.safeParse({
    title: formData.get("title") ?? "",
    artist: formData.get("artist") ?? "",
    contributorName: formData.get("contributorName"),
  });
  if (!fields.success) {
    return NextResponse.json(
      { error: "validation", details: fields.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File) || fileEntry.size === 0) {
    return NextResponse.json({ error: "file_required" }, { status: 400 });
  }
  if (fileEntry.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: "file_too_large" }, { status: 400 });
  }

  const buffer = Buffer.from(await fileEntry.arrayBuffer());
  const mimeType = sniffUpload(buffer);
  if (!mimeType) {
    return NextResponse.json({ error: "unsupported_file" }, { status: 415 });
  }
  const fromName = parseLegacyFilename(fileEntry.name);

  const result = await createLegacySubmission(getDb(), getBlobStore(), {
    title: fields.data.title || fromName.title || "Untitled",
    artist: fields.data.artist || fromName.artist,
    contributorName: fields.data.contributorName,
    file: {
      buffer,
      mimeType,
      originalFilename: safeUploadName(fileEntry.name, "legacy-upload"),
      sizeBytes: fileEntry.size,
    },
  });

  scheduleExtraction(result.submissionId);

  return NextResponse.json({ ok: true, submissionId: result.submissionId });
}