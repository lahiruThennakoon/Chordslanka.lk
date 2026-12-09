export function getDatabaseUrl(): string {
  const raw = process.env.DATABASE_URL ?? process.env.NEON_DATABASE_URL;
  if (!raw) {
    throw new Error("DATABASE_URL or NEON_DATABASE_URL is not set");
  }
  const trimmed = raw.trim().replace(/^["']|["']$/g, "");
  const parsed = new URL(trimmed);
  // Neon may append this; it can break Node fetch on some Windows/network setups.
  parsed.searchParams.delete("channel_binding");
  return parsed.toString();
}