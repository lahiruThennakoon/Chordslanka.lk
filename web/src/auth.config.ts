import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  secret: process.env.AUTH_SECRET,
  pages: {
    signIn: "/admin/signin",
    verifyRequest: "/admin/signin?check=email",
  },
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60,
  },
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      const isSignIn = pathname === "/admin/signin";
      const isAdmin = pathname.startsWith("/admin");
      const isAdminApi = pathname.startsWith("/api/admin");

      if ((isAdmin && !isSignIn) || isAdminApi) {
        return !!auth?.user;
      }
      return true;
    },
    jwt({ token, user }) {
      if (user?.email) {
        token.email = user.email;
      }
      return token;
    },
    session({ session, token }) {
      if (token.email && session.user) {
        session.user.email = token.email as string;
      }
      return session;
    },
  },
  trustHost: true,
} satisfies NextAuthConfig;