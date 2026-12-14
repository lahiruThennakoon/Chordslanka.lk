"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { signInAction, signUpAction, type AccountFormState } from "@/app/(site)/account-actions";
import { MIN_PASSWORD_LENGTH } from "@/lib/member-input";
import { loadMember } from "@/lib/member";

const IDLE: AccountFormState = { status: "idle" };

const inputClass =
  "mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 outline-none focus:border-accent focus:ring-4 focus:ring-accent/25";
const labelClass = "block text-sm font-medium text-zinc-800";

/** The sign-in and sign-up forms; they differ by one field. */
export function AccountForm({ mode, next }: { mode: "signin" | "signup"; next: string }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(mode === "signup" ? signUpAction : signInAction, IDLE);
  const done = state.status === "ok";

  useEffect(() => {
    if (!done) return;
    // The header and the favourites learn who signed in before the page changes.
    void loadMember(true).then(() => router.replace(next));
  }, [done, next, router]);

  const other = mode === "signup" ? "signin" : "signup";
  const otherHref = `/${other}?next=${encodeURIComponent(next)}`;

  return (
    <form action={action} className="relative space-y-4">
      {mode === "signup" ? (
        <>
          <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
            <label>
              Website
              <input type="text" name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <div>
            <label htmlFor="account-name" className={labelClass}>
              Your name
            </label>
            <input
              id="account-name"
              name="name"
              required
              minLength={2}
              maxLength={60}
              autoComplete="name"
              defaultValue={state.status === "error" ? state.name : undefined}
              className={inputClass}
            />
          </div>
        </>
      ) : null}
      <div>
        <label htmlFor="account-email" className={labelClass}>
          Email
        </label>
        <input
          id="account-email"
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          defaultValue={state.status === "error" ? state.email : undefined}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="account-password" className={labelClass}>
          Password
        </label>
        <input
          id="account-password"
          name="password"
          type="password"
          required
          minLength={mode === "signup" ? MIN_PASSWORD_LENGTH : 1}
          maxLength={200}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          className={inputClass}
        />
        {mode === "signup" ? (
          <p className="mt-1.5 text-xs text-zinc-500">
            At least {MIN_PASSWORD_LENGTH} characters.
          </p>
        ) : (
          <p className="mt-1.5 text-right text-sm">
            <Link href="/forgot-password" className="font-medium text-rose-700 underline">
              Forgot your password?
            </Link>
          </p>
        )}
      </div>
      <p role="alert" className="text-sm font-medium text-rose-700">
        {state.status === "error" ? state.message : null}
      </p>
      <button
        type="submit"
        disabled={pending || done}
        className="w-full rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-onaccent hover:bg-accent-strong disabled:opacity-60"
      >
        {done ? "Signed in…" : pending ? "One moment…" : mode === "signup" ? "Create account" : "Sign in"}
      </button>
      <p className="text-center text-sm text-zinc-600">
        {mode === "signup" ? "Already have an account?" : "New here?"}{" "}
        <Link href={otherHref} className="font-medium text-rose-700 underline">
          {mode === "signup" ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}
