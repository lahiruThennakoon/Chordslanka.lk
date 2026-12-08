"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { verifyAdminAllowlist } from "./actions";

type SignInFormProps = {
  callbackUrl: string;
  configuredAdminEmail?: string;
};

export function SignInForm({
  callbackUrl,
  configuredAdminEmail,
}: SignInFormProps) {
  const [email, setEmail] = useState(configuredAdminEmail ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
        setError(
          "Couldn't send the magic link. Restart npm run dev after .env changes, then check the terminal for [auth] Magic link, or set RESEND_API_KEY.",
        );
        return;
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