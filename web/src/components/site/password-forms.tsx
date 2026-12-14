"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import {
  requestPasswordResetAction,
  resetPasswordAction,
  type PasswordFormState,
} from "@/app/(site)/password-actions";
import { MIN_PASSWORD_LENGTH } from "@/lib/member-input";
import { loadMember } from "@/lib/member";

const IDLE: PasswordFormState = { status: "idle" };
const inputClass =
  "mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 outline-none focus:border-accent focus:ring-4 focus:ring-accent/25";
const labelClass = "block text-sm font-medium text-zinc-800";
const buttonClass =
  "w-full rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-onaccent hover:bg-accent-strong disabled:opacity-60";

/** Ask for a reset link by email. */
export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordResetAction, IDLE);

  if (state.status === "ok") {
    return (
      <div role="status" className="space-y-3 text-sm text-zinc-700">
        <p className="font-semibold text-zinc-900">Check your email.</p>
        <p>
          If that address has an account, a link to choose a new password is on its way. It works for one
          hour. Look in the spam folder if it has not arrived in a few minutes.
        </p>
        <p>
          <Link href="/signin" className="font-medium text-rose-700 underline">
            Back to sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="reset-email" className={labelClass}>
          Email
        </label>
        <input
          id="reset-email"
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          className={inputClass}
        />
      </div>
      <p role="alert" className="text-sm font-medium text-rose-700">
        {state.status === "error" ? state.message : null}
      </p>
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "One moment…" : "Email me a link"}
      </button>
      <p className="text-center text-sm text-zinc-600">
        Remembered it?{" "}
        <Link href="/signin" className="font-medium text-rose-700 underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}

/** Choose a new password with the link from the email. */
export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(resetPasswordAction, IDLE);
  const done = state.status === "ok";

  useEffect(() => {
    if (!done) return;
    void loadMember(true).then(() => router.replace("/favorites"));
  }, [done, router]);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <div>
        <label htmlFor="reset-password" className={labelClass}>
          New password
        </label>
        <input
          id="reset-password"
          name="password"
          type="password"
          required
          minLength={MIN_PASSWORD_LENGTH}
          maxLength={200}
          autoComplete="new-password"
          className={inputClass}
        />
        <p className="mt-1.5 text-xs text-zinc-500">
          At least {MIN_PASSWORD_LENGTH} characters. You will be signed out on your other devices.
        </p>
      </div>
      <p role="alert" className="text-sm font-medium text-rose-700">
        {state.status === "error" ? (
          <>
            {state.message}{" "}
            <Link href="/forgot-password" className="underline">
              Send a new link
            </Link>
          </>
        ) : null}
      </p>
      <button type="submit" disabled={pending || done} className={buttonClass}>
        {done ? "Signed in…" : pending ? "One moment…" : "Save new password"}
      </button>
    </form>
  );
}
