import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { requireAdminSession } from "@/lib/admin-api";
import { getBlobStore } from "@/lib/storage";
import { createLegacySubmission } from "@/server/services/create-legacy-submission";
import { MAX_UPLOAD_BYTES, uploadFieldsSchema } from "@/server/upload/schema";

const legacyFieldsSchema = uploadFieldsSchema.omit({ contributorName: true });

export async function POST(request: Request) {
  const { response } = await requireAdminSession();
  if (response) return response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "invalid_form" }, { status: 400 });
  }

  const fields = legacyFieldsSchema.safeParse({
    title: formData.get("title"),
    artist: formData.get("artist"),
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

  const result = await createLegacySubmission(getDb(), getBlobStore(), {
    title: fields.data.title,
    artist: fields.data.artist,
    file: {
      buffer,
      mimeType: fileEntry.type || "application/octet-stream",
      originalFilename: fileEntry.name || "legacy-upload",
      sizeBytes: fileEntry.size,
    },
  });

  return NextResponse.json({ ok: true, submissionId: result.submissionId });
}