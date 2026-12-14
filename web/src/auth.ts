import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { EmailSignInError } from "@auth/core/errors";
import { eq } from "drizzle-orm";
import NextAuth from "next-auth";
import { Resend } from "resend";
import { authConfig } from "@/auth.config";
import {
  getAuthEmailFrom,
  getResendApiKey,
  isAuthDevelopment,
} from "@/lib/auth-mail";
import { ensureAuthUrl } from "@/lib/ensure-auth-url";
import { getDb } from "@/db";
import { countAttempt } from "@/lib/rate-limit/attempts";

const MAGIC_LINKS_PER_HOUR = 5;

ensureAuthUrl();
import {
  adminUsers,
  authAccounts,
  authSessions,
  authUsers,
  authVerificationTokens,
} from "@/db/schema";

function createAdapter() {
  const dbUrl = process.env.DATABASE_URL ?? process.env.NEON_DATABASE_URL;
  if (!dbUrl?.trim()) {
    console.error(
      "[auth] DATABASE_URL is not set; email sign-in requires the database adapter.",
    );
    return undefined;
  }
  try {
    return DrizzleAdapter(getDb(), {
      usersTable: authUsers,
      accountsTable: authAccounts,
      sessionsTable: authSessions,
      verificationTokensTable: authVerificationTokens,
    });
  } catch (error) {
    console.error("[auth] Failed to create Drizzle adapter:", error);
    return undefined;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  secret: process.env.AUTH_SECRET,
  adapter: createAdapter(),
  providers: [
    {
      id: "email",
      type: "email",
      name: "Email",
      from: getAuthEmailFrom(),
      maxAge: 15 * 60,
      async sendVerificationRequest({ identifier: email, url }) {
        if (isAuthDevelopment()) {
          console.info("[auth] Magic link (dev):", url);
          return;
        }

        // A sign-in page that sends mail can be used to flood an inbox; a few an hour is plenty.
        const sent = await countAttempt(getDb(), `admin-link:${email.trim().toLowerCase()}`);
        if (sent > MAGIC_LINKS_PER_HOUR) {
          throw new EmailSignInError("Too many sign-in emails for this address. Try again in an hour.");
        }

        const apiKey = getResendApiKey();
        if (!apiKey) {
          console.error("[auth] RESEND_API_KEY is not set in production");
          throw new EmailSignInError(
            "RESEND_API_KEY is not configured. Add it in Vercel env vars.",
          );
        }

        const resend = new Resend(apiKey);
        const from = getAuthEmailFrom();
        const { error } = await resend.emails.send({
          from,
          to: email,
          subject: "Chordslanka admin sign-in",
          html: `<p>Sign in to Chordslanka admin:</p><p><a href="${url}">Continue</a></p><p>This link expires in 15 minutes.</p>`,
        });
        if (error) {
          console.error("[auth] Resend error:", error);
          const msg = error.message ?? "Resend rejected the send.";
          const hint =
            from.includes("@chordslanka.lk") &&
            !from.includes("onboarding@resend.dev")
              ? `${msg} Verify chordslanka.lk in Resend or set EMAIL_FROM=onboarding@resend.dev in Vercel.`
              : msg;
          throw new EmailSignInError(hint);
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
      try {
        const db = getDb();
        const rows = await db
          .select()
          .from(adminUsers)
          .where(eq(adminUsers.email, email))
          .limit(1);
        return rows.length > 0;
      } catch (error) {
        console.error("[auth] Admin allowlist check failed:", error);
        return false;
      }
    },
  },
});