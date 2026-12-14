import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { clientIpFrom } from "@/lib/http/client-ip";
import { countAttempt } from "@/lib/rate-limit/attempts";
import { withDbRetry } from "@/server/db-retry";
import { confirmEmail } from "@/server/email-verification";
import { requestOrigin } from "@/server/google-signin";

const TRIES_PER_HOUR = 30;

/** The link in the "confirm your email" message lands here. */
export async function GET(request: NextRequest) {
  const origin = requestOrigin(request.headers, request.nextUrl.origin);
  const to = (result: "ok" | "expired") => NextResponse.redirect(new URL(`/email-confirmed?result=${result}`, origin));
  try {
    const db = getDb();
    const tries = await withDbRetry(() => countAttempt(db, `verify-try:${clientIpFrom(request.headers)}`));
    if (tries > TRIES_PER_HOUR) return to("expired");
    return to((await confirmEmail(db, request.nextUrl.searchParams.get("token") ?? "")) ? "ok" : "expired");
  } catch (error) {
    console.error("[account] email confirmation failed:", error);
    return to("expired");
  }
}
