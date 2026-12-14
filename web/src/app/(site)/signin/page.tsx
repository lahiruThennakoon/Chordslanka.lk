import type { Metadata } from "next";
import { AccountForm } from "@/components/site/account-form";
import { PageHeading } from "@/components/site/site-shell";
import { safeNextPath } from "@/lib/member-input";
import { googleSignInEnabled } from "@/server/google-signin";

export const instant = false;

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

type PageProps = { searchParams: Promise<{ next?: string; problem?: string }> };

const PROBLEMS: Record<string, string> = {
  google: "Signing in with Google did not work. Try again, or use your email and password.",
  busy: "Too many tries from here. Wait an hour and try again.",
};

export default async function Page({ searchParams }: PageProps) {
  const { next, problem } = await searchParams;
  return (
    <div className="mx-auto max-w-md">
      <PageHeading eyebrow="Account" title="Sign in" lead="Your favourites follow you to every phone and computer you sign in on." />
      <div className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8">
        <AccountForm
          mode="signin"
          next={safeNextPath(next)}
          google={googleSignInEnabled()}
          notice={problem ? PROBLEMS[problem] : undefined}
        />
      </div>
    </div>
  );
}
