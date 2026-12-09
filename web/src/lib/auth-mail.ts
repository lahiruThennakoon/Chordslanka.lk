/** Default matches Resend sandbox (no custom domain). */
export function getAuthEmailFrom(): string {
  return process.env.EMAIL_FROM?.trim() || "onboarding@resend.dev";
}

export function getResendApiKey(): string | undefined {
  const key = process.env.RESEND_API_KEY?.trim();
  return key || undefined;
}

/** True for `next dev` and other non-production local runs (terminal magic link). */
export function isAuthDevelopment(): boolean {
  if (process.env.NODE_ENV === "development") {
    return true;
  }
  const authUrl = process.env.AUTH_URL?.trim();
  if (!authUrl) {
    return false;
  }
  try {
    const host = new URL(authUrl).hostname;
    return host === "localhost" || host === "127.0.0.1";
  } catch {
    return false;
  }
}