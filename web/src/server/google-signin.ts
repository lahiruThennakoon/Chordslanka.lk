import { randomBytes } from "node:crypto";

/**
 * Sign-in with Google for members of the public site. It is on only when both
 * settings are present, so the site works the same without them.
 */
const clientId = () => process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
const clientSecret = () => process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";

export const googleSignInEnabled = (): boolean => clientId() !== "" && clientSecret() !== "";

/** The cookie that ties the trip to Google back to the browser that started it. */
export const GOOGLE_STATE_COOKIE = "cl_g";
export const GOOGLE_STATE_MINUTES = 10;

export const newGoogleState = (): string => randomBytes(24).toString("base64url");

/** The address Google sends the visitor back to; it must be listed in the Google Cloud console. */
export function googleCallbackUrl(headers: Headers, fallbackOrigin: string): string {
  return `${requestOrigin(headers, fallbackOrigin)}/api/member/google/callback`;
}

/** The address the visitor is actually on (www), whatever the server was told its own address is. */
export function requestOrigin(headers: Headers, fallbackOrigin: string): string {
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  const local = host?.startsWith("localhost") || host?.startsWith("127.0.0.1");
  return host ? `${local ? "http" : "https"}://${host}` : fallbackOrigin;
}

export function googleAuthUrl(state: string, callbackUrl: string): string {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId());
  url.searchParams.set("redirect_uri", callbackUrl);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

export type GoogleProfile = { sub: string; email: string; name: string };

/** Swap the code Google sent back for who the person is. Null when Google says no or the email is unconfirmed. */
export async function fetchGoogleProfile(code: string, callbackUrl: string): Promise<GoogleProfile | null> {
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId(),
      client_secret: clientSecret(),
      redirect_uri: callbackUrl,
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  });
  if (!tokenResponse.ok) return null;
  const token = (await tokenResponse.json()) as { access_token?: unknown };
  if (typeof token.access_token !== "string") return null;

  const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { authorization: `Bearer ${token.access_token}` },
    cache: "no-store",
  });
  if (!profileResponse.ok) return null;
  const profile = (await profileResponse.json()) as Record<string, unknown>;
  const { sub, email, name } = profile;
  const verified = profile.email_verified === true || profile.email_verified === "true";
  if (typeof sub !== "string" || typeof email !== "string" || !verified) return null;
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail.includes("@") || cleanEmail.length > 254 || sub.length > 255) return null;
  const cleanName = (typeof name === "string" ? name.trim() : "") || cleanEmail.split("@")[0];
  return { sub, email: cleanEmail, name: cleanName.slice(0, 60) };
}
