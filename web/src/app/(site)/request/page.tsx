import type { Metadata } from "next";
import Link from "next/link";
import { RequestSongForm } from "@/components/site/inbox-forms";
import { PageHeading } from "@/components/site/site-shell";

export const instant = false;

export const metadata: Metadata = {
  title: "Request a song",
  description: "Ask for the chords of a Sinhala song that is not on Chordslanka yet.",
};

type PageProps = { searchParams: Promise<{ title?: string; artist?: string }> };

export default async function RequestPage({ searchParams }: PageProps) {
  const { title, artist } = await searchParams;
  return (
    <div className="mx-auto max-w-xl">
      <PageHeading
        eyebrow="Take part"
        title="Request a song"
        lead="Tell us which song you want the chords for. No account needed."
      />
      <div className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8">
        <RequestSongForm title={title?.slice(0, 200)} artistName={artist?.slice(0, 200)} />
      </div>
      <p className="mt-6 text-sm text-zinc-600">
        Already know the chords?{" "}
        <Link href="/upload" className="font-medium text-rose-700 underline">
          Add the song yourself
        </Link>
        .
      </p>
    </div>
  );
}
