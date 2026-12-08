import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { submissionFiles, submissions } from "@/db/schema";
import { requireAdminSession } from "@/lib/admin-api";
import { getBlobStore } from "@/lib/storage";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { response } = await requireAdminSession();
  if (response) return response;

  const { id } = await context.params;
  const db = getDb();

  const sub = await db
    .select({ status: submissions.status })
    .from(submissions)
    .where(eq(submissions.id, id))
    .limit(1);
  if (!sub[0] || sub[0].status !== "pending") {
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

  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Disposition": `attachment; filename="${encodeURIComponent(file.originalFilename)}"`,
      "Content-Length": String(file.sizeBytes),
    },
  });
}