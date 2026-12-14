import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/member-input";
import {
  GOOGLE_STATE_COOKIE,
  GOOGLE_STATE_MINUTES,
  googleAuthUrl,
  googleCallbackUrl,
  googleSignInEnabled,
  newGoogleState,
  requestOrigin,
} from "@/server/google-signin";

/** Start a sign-in with Google: remember this browser, then send it to Google. */
export async function GET(request: NextRequest) {
  const next = safeNextPath(request.nextUrl.searchParams.get("next") ?? undefined);
  if (!googleSignInEnabled()) {
    return NextResponse.redirect(new URL(`/signin?next=${encodeURIComponent(next)}`, requestOrigin(request.headers, request.nextUrl.origin)));
  }
  const state = newGoogleState();
  const jar = await cookies();
  jar.set(GOOGLE_STATE_COOKIE, `${state}.${Buffer.from(next).toString("base64url")}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // Lax, so the cookie is still sent when Google sends the visitor back.
    sameSite: "lax",
    path: "/api/member/google",
    maxAge: GOOGLE_STATE_MINUTES * 60,
  });
  return NextResponse.redirect(googleAuthUrl(state, googleCallbackUrl(request.headers, request.nextUrl.origin)));
}
