import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { runLegacyExtractionBatch } from "@/server/services/legacy-extraction";

/** Sinhala OCR runs for seconds per page; the default timeout kills it. */
export const maxDuration = 300;

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const secret = process.env.CRON_SECRET?.trim();
  if (secret) {
    if (authHeader !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
  } else if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "CRON_SECRET not configured" },
      { status: 503 },
    );
  }

  const result = await runLegacyExtractionBatch(getDb());
  return NextResponse.json({ ok: true, ...result });
}