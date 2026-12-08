import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { requireAdminSession } from "@/lib/admin-api";
import { getBlobStore } from "@/lib/storage";
import { rejectSubmission } from "@/server/services/reject-submission";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: RouteContext) {
  const { session, response } = await requireAdminSession();
  if (response) return response;

  const { id } = await context.params;
  const result = await rejectSubmission(getDb(), getBlobStore(), id);

  if (!result.ok) {
    const status = result.error === "not_found" ? 404 : 400;
    return NextResponse.json({ error: result.error }, { status });
  }

  return NextResponse.json({
    ok: true,
    rejectedBy: session!.user!.email,
  });
}