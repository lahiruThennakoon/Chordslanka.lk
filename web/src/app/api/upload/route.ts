import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { getClientIp } from "@/lib/http/client-ip";
import { safeUploadName, sniffUpload } from "@/lib/upload/file-type";
import { checkUploadRateLimit } from "@/lib/rate-limit/upload";
import { getBlobStore } from "@/lib/storage";
import { verifyTurnstileToken } from "@/lib/turnstile/verify";
import { createPublicSubmission } from "@/server/services/create-public-submission";
import { scheduleExtraction } from "@/server/services/schedule-extraction";
import { MAX_UPLOAD_BYTES, uploadFieldsSchema } from "@/server/upload/schema";

/** The response returns at once, but OCR runs on after() within this budget. */
export const maxDuration = 300;

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = await checkUploadRateLimit(getDb(), ip);
  if (!rate.ok) {
    return NextResponse.json(
      {
        error: "rate_limited",
        message:
          rate.reason === "hour"
            ? "Too many uploads this hour. Try again later."
            : "Daily upload limit reached. Try again tomorrow.",
      },
      { status: 429 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "invalid_form" }, { status: 400 });
  }

  const turnstile = await verifyTurnstileToken(
    formData.get("cf-turnstile-response")?.toString(),
  );
  if (!turnstile.ok) {
    return NextResponse.json(
      { error: "turnstile_failed", reason: turnstile.reason },
      { status: 400 },
    );
  }

  const fields = uploadFieldsSchema.safeParse({
    title: formData.get("title"),
    artist: formData.get("artist"),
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
    return NextResponse.json(
      { error: "file_too_large", maxBytes: MAX_UPLOAD_BYTES },
      { status: 413 },
    );
  }

  const buffer = Buffer.from(await fileEntry.arrayBuffer());
  // The type is read from the file itself; what the sender calls it is ignored.
  const mimeType = sniffUpload(buffer);
  if (!mimeType) {
    return NextResponse.json(
      { error: "unsupported_file", message: "Send a photo (JPEG, PNG, WebP), a PDF or a plain text file." },
      { status: 415 },
    );
  }
  const originalFilename = safeUploadName(fileEntry.name, "upload.bin");

  try {
    const result = await createPublicSubmission(getDb(), getBlobStore(), {
      title: fields.data.title,
      artist: fields.data.artist,
      contributorName: fields.data.contributorName,
      file: {
        buffer,
        mimeType,
        originalFilename,
        sizeBytes: buffer.length,
      },
    });

    scheduleExtraction(result.submissionId);

    return NextResponse.json(
      { ok: true, submissionId: result.submissionId },
      { status: 201 },
    );
  } catch (err) {
    console.error("[upload] failed", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}