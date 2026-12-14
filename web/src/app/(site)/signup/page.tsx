import type { Metadata } from "next";
import { AccountForm } from "@/components/site/account-form";
import { PageHeading } from "@/components/site/site-shell";
import { safeNextPath } from "@/lib/member-input";
import { googleSignInEnabled } from "@/server/google-signin";

export const instant = false;

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

type PageProps = { searchParams: Promise<{ next?: string }> };

export default async function Page({ searchParams }: PageProps) {
  const { next } = await searchParams;
  return (
    <div className="mx-auto max-w-md">
      <PageHeading eyebrow="Account" title="Create an account" lead="Save songs once and find them on every phone and computer you sign in on." />
      <div className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8">
        <AccountForm mode="signup" next={safeNextPath(next)} google={googleSignInEnabled()} />
      </div>
    </div>
  );
}
