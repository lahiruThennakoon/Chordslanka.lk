import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { submissionFiles, submissions } from "@/db/schema";
import { requireAdminSession } from "@/lib/admin-api";
import { getBlobStore } from "@/lib/storage";
import { servedType } from "@/lib/upload/file-type";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { response } = await requireAdminSession();
  if (response) return response;

  const { id } = await context.params;
  if (!UUID.test(id)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const db = getDb();

  const sub = await db
    .select({ id: submissions.id })
    .from(submissions)
    .where(eq(submissions.id, id))
    .limit(1);
  if (!sub[0]) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const files = await db
    .select()
    .from(submissionFiles)
    .where(eq(submissionFiles.submissionId, id))
    .limit(1);
  const file = files[0];
  if (!file) {
    return NextResponse.json({ error: "no_file" }, { status: 404 });
  }

  const data = await getBlobStore().get(file.storageKey);
  if (!data) {
    return NextResponse.json({ error: "blob_missing" }, { status: 404 });
  }

  const url = new URL(_request.url);
  const forceDownload = url.searchParams.get("download") === "1";
  const safeName = file.originalFilename.replace(/[^\w.\- ()]/g, "_");
  // Files come from strangers. Only pictures, PDFs and plain text are shown in
  // place; anything else, a web page or an SVG above all, is download-only.
  const served = servedType(file.mimeType);
  const inline = !forceDownload && served.inline;
  const disposition = inline
    ? `inline; filename="${safeName}"`
    : `attachment; filename="${safeName}"`;

  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": inline ? served.contentType : "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      // Nothing in the file may run or load anything. A PDF is left to the
      // browser's own viewer, which a sandbox would switch off.
      "Content-Security-Policy":
        served.contentType === "application/pdf"
          ? "default-src 'none'; style-src 'unsafe-inline'; object-src 'self'; frame-ancestors 'self'"
          : "default-src 'none'; style-src 'unsafe-inline'; sandbox; frame-ancestors 'self'",
      "Content-Disposition": disposition,
      "Content-Length": String(data.length),
      "Cache-Control": "private, no-store",
    },
  });
}