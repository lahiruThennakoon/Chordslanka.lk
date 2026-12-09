export async function verifyTurnstileToken(
  token: string | null | undefined,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (process.env.TURNSTILE_ENABLED !== "true") {
    return { ok: true };
  }

  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    console.error("[turnstile] TURNSTILE_ENABLED but no TURNSTILE_SECRET_KEY");
    return { ok: false, reason: "misconfigured" };
  }

  if (!token) {
    return { ok: false, reason: "missing_token" };
  }

  const body = new URLSearchParams({
    secret,
    response: token,
  });

  const res = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    { method: "POST", body, headers: { "Content-Type": "application/x-www-form-urlencoded" } },
  );

  const data = (await res.json()) as { success?: boolean };
  if (!data.success) {
    return { ok: false, reason: "invalid_token" };
  }

  return { ok: true };
}

export function isTurnstileEnabled(): boolean {
  return (
    process.env.TURNSTILE_ENABLED === "true" &&
    Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)
  );
}