import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/site/site-shell";

export const instant = false;

export const metadata: Metadata = { title: "Email confirmation", robots: { index: false } };

type PageProps = { searchParams: Promise<{ result?: string }> };

export default async function Page({ searchParams }: PageProps) {
  const ok = (await searchParams).result === "ok";
  return (
    <div className="mx-auto max-w-md">
      <PageHeading
        eyebrow="Account"
        title={ok ? "Email confirmed" : "That link did not work"}
        lead={
          ok
            ? "Thank you. Your account is all set."
            : "The link has expired or was already used. Sign in and ask for a new one from your favourites page."
        }
      />
      <Link
        href="/favorites"
        className="inline-flex rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-onaccent hover:bg-accent-strong"
      >
        Go to your favourites
      </Link>
    </div>
  );
}
