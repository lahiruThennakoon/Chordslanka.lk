import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { requireAdminSession } from "@/lib/admin-api";
import { approveSubmission } from "@/server/services/approve-submission";

const bodySchema = z.object({
  ackDuplicate: z.boolean().optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const { session, response } = await requireAdminSession();
  if (response) return response;

  const { id } = await context.params;
  let body: z.infer<typeof bodySchema> = {};
  try {
    const json = await request.json();
    body = bodySchema.parse(json);
  } catch {
    body = {};
  }

  const result = await approveSubmission(getDb(), id, {
    ackDuplicate: body.ackDuplicate,
  });

  if (!result.ok) {
    if (result.error === "duplicate_warning") {
      return NextResponse.json(
        {
          error: "duplicate_warning",
          existingSongId: result.existingSongId,
          existingTitle: result.existingTitle,
        },
        { status: 409 },
      );
    }
    const status = result.error === "not_found" ? 404 : 400;
    return NextResponse.json({ error: result.error }, { status });
  }

  return NextResponse.json({
    ok: true,
    songId: result.songId,
    approvedBy: session!.user!.email,
  });
}