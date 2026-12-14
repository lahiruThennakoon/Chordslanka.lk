export type SignUpInput = { name: string; email: string; password: string };
export type SignInInput = { email: string; password: string };

type Result<T> = { ok: true; value: T } | { ok: false; message: string };

export const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 200;

const text = (value: unknown) => (typeof value === "string" ? value : "");

/** Emails are compared lower-cased, so one address is one account. */
export function normalizeEmail(raw: unknown): string | null {
  const email = text(raw).trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return null;
  return email;
}

export function parseSignUp(input: Record<string, unknown>): Result<SignUpInput> {
  const name = text(input.name).replace(/\s+/g, " ").trim();
  if (name.length < 2) return { ok: false, message: "Tell us your name." };
  if (name.length > 60) return { ok: false, message: "That name is too long." };
  const email = normalizeEmail(input.email);
  if (!email) return { ok: false, message: "That does not look like an email address." };
  const password = text(input.password);
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, message: `Use a password of at least ${MIN_PASSWORD_LENGTH} characters.` };
  }
  if (password.length > MAX_PASSWORD_LENGTH) return { ok: false, message: "That password is too long." };
  return { ok: true, value: { name, email, password } };
}

export function parseSignIn(input: Record<string, unknown>): Result<SignInInput> {
  const email = normalizeEmail(input.email);
  const password = text(input.password);
  if (!email || !password || password.length > MAX_PASSWORD_LENGTH) {
    return { ok: false, message: "Enter your email and password." };
  }
  return { ok: true, value: { email, password } };
}

/** Where to go after signing in: only a path on this site, never another host. */
export function safeNextPath(raw: unknown): string {
  const next = text(raw);
  return /^\/(?![/\\])[^\s]*$/.test(next) && !next.startsWith("/admin") && !next.startsWith("/api")
    ? next
    : "/favorites";
}
