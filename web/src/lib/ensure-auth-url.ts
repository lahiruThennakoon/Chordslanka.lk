/** Auth.js needs AUTH_URL; Vercel sets VERCEL_* without requiring dashboard copy-paste. */
export function ensureAuthUrl(): void {
  if (process.env.AUTH_URL?.trim()) {
    return;
  }
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (production) {
    process.env.AUTH_URL = production.startsWith("http")
      ? production
      : `https://${production}`;
    return;
  }
  const deployment = process.env.VERCEL_URL?.trim();
  if (deployment) {
    process.env.AUTH_URL = `https://${deployment}`;
  }
}