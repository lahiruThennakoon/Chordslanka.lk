"use client";

import { signIn } from "next-auth/react";
import { useState, useSyncExternalStore } from "react";
import { verifyAdminAllowlist } from "./actions";

/** Where this browser keeps the address last used to sign in, so staff need not retype it. */
const REMEMBERED_KEY = "chordslanka:admin-email";
const noSubscription = () => () => {};
const readRemembered = () => {
  try {
    return window.localStorage.getItem(REMEMBERED_KEY) ?? "";
  } catch {
    return "";
  }
};

export type AdminAuthEnvStatus = {
  isProduction: boolean;
  hasDatabaseUrl: boolean;
  hasAuthSecret: boolean;
  hasResendKey: boolean;
  authUrl: string | null;
  emailFrom: string;
  emailFromIncludesResendDev: boolean;
};

type SignInFormProps = {
  callbackUrl: string;
  configuredAdminEmail?: string;
  envStatus: AdminAuthEnvStatus;
};

export function SignInForm({
  callbackUrl,
  configuredAdminEmail,
  envStatus,
}: SignInFormProps) {
  // The address is never sent with the page on the live site; it comes back from this browser.
  const remembered = useSyncExternalStore(noSubscription, readRemembered, () => "");
  const [typed, setEmail] = useState<string | null>(null);
  const email = typed ?? (configuredAdminEmail || remembered);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const missingSettings = [
    envStatus.hasDatabaseUrl ? null : "DATABASE_URL",
    envStatus.hasAuthSecret ? null : "AUTH_SECRET",
    envStatus.hasResendKey ? null : "RESEND_API_KEY",
    envStatus.authUrl ? null : "AUTH_URL",
  ].filter((name): name is string => name !== null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const normalized = email.trim().toLowerCase();
      const allowed = await verifyAdminAllowlist(normalized);
      if (!allowed.ok) {
        const hint = allowed.hint ?? configuredAdminEmail;
        setError(
          hint
            ? `That email isn't allowlisted. Use ${hint}, or set ADMIN_SEED_EMAIL in .env and run npm run seed:admin.`
            : "That email isn't on the admin allowlist.",
        );
        return;
      }

      const result = await signIn("email", {
        email: normalized,
        redirect: false,
        callbackUrl,
      });
      if (result?.error) {
        const code = result.error;
        if (envStatus.isProduction) {
          const resendFromHint =
            envStatus.emailFrom.includes("@chordslanka.lk") &&
            !envStatus.emailFromIncludesResendDev
              ? " If EMAIL_FROM uses @chordslanka.lk, verify the domain in Resend (SPF/DKIM) or temporarily set EMAIL_FROM=onboarding@resend.dev and redeploy."
              : envStatus.emailFromIncludesResendDev
                ? " With onboarding@resend.dev, Resend only delivers to the email on your Resend account."
                : "";
          setError(
            `Couldn't send the magic link (${code}). Check Vercel Production: DATABASE_URL, AUTH_SECRET, AUTH_URL, RESEND_API_KEY, EMAIL_FROM=${envStatus.emailFrom} — then redeploy.${resendFromHint}`,
          );
        } else {
          setError(
            `Couldn't send the magic link (${code}). Restart npm run dev and check the terminal for [auth] Magic link (dev).`,
          );
        }
        return;
      }
      try {
        window.localStorage.setItem(REMEMBERED_KEY, normalized);
      } catch {
        // Private browsing: the address is simply typed again next time.
      }
      window.location.href = `/admin/signin?check=email&callbackUrl=${encodeURIComponent(callbackUrl)}`;
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-md border border-zinc-200 bg-white p-6 shadow-sm"
    >
      <label className="block text-sm font-medium">
        Email
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
          placeholder={configuredAdminEmail ?? "admin@chordslanka.lk"}
        />
      </label>
      {configuredAdminEmail ? (
        <p className="text-xs text-zinc-500">
          Allowlisted admin from env: {configuredAdminEmail}
        </p>
      ) : null}
      {/* Visitors see nothing about the setup unless a required setting is absent. */}
      {envStatus.isProduction && missingSettings.length > 0 ? (
        <p className="text-xs text-red-600">
          Sign-in is not fully set up. Missing on the server: {missingSettings.join(", ")}.
        </p>
      ) : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-md bg-zinc-900 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
      >
        {loading ? "Sending…" : "Send magic link"}
      </button>
    </form>
  );
}