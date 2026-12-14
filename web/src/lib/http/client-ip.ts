type HeaderReader = { get(name: string): string | null };

/**
 * The visitor's address, for rate limits. On Vercel the platform sets these
 * headers itself and overwrites anything the visitor sent; its own header is
 * preferred because nothing in front of it can add to it.
 */
export function clientIpFrom(headers: HeaderReader): string {
  const first = (value: string | null) => value?.split(",")[0]?.trim() || "";
  return (
    first(headers.get("x-vercel-forwarded-for")) ||
    first(headers.get("x-real-ip")) ||
    first(headers.get("x-forwarded-for")) ||
    "unknown"
  );
}

export function getClientIp(request: Request): string {
  return clientIpFrom(request.headers);
}
