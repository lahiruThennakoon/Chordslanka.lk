import { getAuthEmailFrom, getResendApiKey } from "@/lib/auth-mail";
import { ensureAuthUrl } from "@/lib/ensure-auth-url";

/** Booleans only — safe to show on admin sign-in for production debugging. */
export function getAdminAuthEnvStatus() {
  ensureAuthUrl();
  const dbUrl = process.env.DATABASE_URL ?? process.env.NEON_DATABASE_URL;
  return {
    isProduction: process.env.NODE_ENV === "production",
    hasDatabaseUrl: !!dbUrl?.trim(),
    hasAuthSecret: !!process.env.AUTH_SECRET?.trim(),
    hasResendKey: !!getResendApiKey(),
    authUrl: process.env.AUTH_URL?.trim() || null,
    emailFrom: getAuthEmailFrom(),
    emailFromIncludesResendDev: getAuthEmailFrom().includes(
      "onboarding@resend.dev",
    ),
  };
}