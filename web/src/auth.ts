import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { eq } from "drizzle-orm";
import NextAuth from "next-auth";
import { Resend } from "resend";
import { authConfig } from "@/auth.config";
import { getDb } from "@/db";
import {
  adminUsers,
  authAccounts,
  authSessions,
  authUsers,
  authVerificationTokens,
} from "@/db/schema";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

function createAdapter() {
  const dbUrl = process.env.DATABASE_URL ?? process.env.NEON_DATABASE_URL;
  if (!dbUrl) {
    return undefined;
  }
  return DrizzleAdapter(getDb(), {
    usersTable: authUsers,
    accountsTable: authAccounts,
    sessionsTable: authSessions,
    verificationTokensTable: authVerificationTokens,
  });
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: createAdapter(),
  providers: [
    {
      id: "email",
      type: "email",
      name: "Email",
      from: process.env.EMAIL_FROM ?? "admin@chordslanka.lk",
      maxAge: 15 * 60,
      async sendVerificationRequest({ identifier: email, url }) {
        if (!resend) {
          if (process.env.NODE_ENV === "development") {
            console.info("[auth] Magic link (no RESEND_API_KEY):", url);
            return;
          }
          throw new Error("RESEND_API_KEY is not configured");
        }
        const from = process.env.EMAIL_FROM ?? "onboarding@resend.dev";
        const { error } = await resend.emails.send({
          from,
          to: email,
          subject: "Chordslanka admin sign-in",
          html: `<p>Sign in to Chordslanka admin:</p><p><a href="${url}">Continue</a></p><p>This link expires in 15 minutes.</p>`,
        });
        if (error) {
          console.error("[auth] Resend error:", error);
          throw new Error(error.message);
        }
      },
    },
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user }) {
      const email = user.email?.trim().toLowerCase();
      if (!email) return false;
      if (!process.env.DATABASE_URL && !process.env.NEON_DATABASE_URL) {
        return false;
      }
      const db = getDb();
      const rows = await db
        .select()
        .from(adminUsers)
        .where(eq(adminUsers.email, email))
        .limit(1);
      return rows.length > 0;
    },
  },
});