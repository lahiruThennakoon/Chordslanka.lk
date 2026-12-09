/** Default matches Resend sandbox (no custom domain). */
export function getAuthEmailFrom(): string {
  return process.env.EMAIL_FROM?.trim() || "onboarding@resend.dev";
}

export function getResendApiKey(): string | undefined {
  const key = process.env.RESEND_API_KEY?.trim();
  return key || undefined;
}

export function isAuthDevelopment(): boolean {
  return process.env.NODE_ENV === "development";
}