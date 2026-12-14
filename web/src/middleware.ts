import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin/signin") {
    return;
  }
  if (!req.auth) {
    if (pathname.startsWith("/api/admin")) {
      return Response.json({ error: "unauthorized" }, { status: 401 });
    }
    // Stay on the host the visitor is on (www), not the one in AUTH_URL.
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    const origin = host ? `${req.nextUrl.protocol}//${host}` : req.nextUrl.origin;
    const signIn = new URL("/admin/signin", origin);
    signIn.searchParams.set(
      "callbackUrl",
      req.nextUrl.pathname + req.nextUrl.search,
    );
    return Response.redirect(signIn);
  }
});

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};