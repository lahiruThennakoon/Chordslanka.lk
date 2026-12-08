export function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL ?? process.env.NEON_DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL or NEON_DATABASE_URL is not set");
  }
  return url;
}