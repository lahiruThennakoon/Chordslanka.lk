import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/site/inbox-forms";
import { PageHeading } from "@/components/site/site-shell";

export const instant = false;

export const metadata: Metadata = {
  title: "Contact",
  description: "Write to the people who run Chordslanka.",
  alternates: { canonical: "/contact" },
};

type PageProps = { searchParams: Promise<{ topic?: string }> };

export default async function ContactPage({ searchParams }: PageProps) {
  const { topic } = await searchParams;
  return (
    <div className="mx-auto max-w-xl">
      <PageHeading
        eyebrow="About"
        title="Contact"
        lead="Questions, removal requests, advertising, or anything about your account."
      />
      <div className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8">
        <ContactForm topic={topic} />
      </div>
      <p className="mt-6 text-sm text-zinc-600">
        For a wrong chord or word, use the link under that song instead. To ask for a song, use{" "}
        <Link href="/request" className="font-medium text-rose-700 underline">
          Request a song
        </Link>
        .
      </p>
    </div>
  );
}
