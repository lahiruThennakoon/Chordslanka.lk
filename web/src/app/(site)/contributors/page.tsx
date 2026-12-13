import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/db";
import { EmptyState, PageHeading } from "@/components/site/site-shell";
import { listContributors } from "@/server/queries/catalog";

export const instant = false;

export const metadata: Metadata = {
  title: "Contributors",
  description: "The people who wrote out the chord sheets on Chordslanka.",
};

export default async function ContributorsPage() {
  const contributors = await listContributors(getDb());
  return (
    <>
      <PageHeading
        title="Contributors"
        lead="The people who worked these songs out and wrote them down."
      />
      {contributors.length === 0 ? (
        <EmptyState>No contributors yet.</EmptyState>
      ) : (
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {contributors.map((contributor, index) => (
            <li key={contributor.name}>
              <Link
                href={`/contributors/${encodeURIComponent(contributor.name)}`}
                className="group flex items-center gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 hover:border-rose-300"
              >
                <span className="w-6 text-right font-mono text-sm font-semibold tabular-nums text-zinc-400">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1 truncate font-medium group-hover:text-rose-700">
                  {contributor.name}
                </span>
                <span className="text-xs tabular-nums text-zinc-500">
                  {contributor.songs} {contributor.songs === 1 ? "song" : "songs"}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-10 text-sm text-zinc-600">
        Want your name here?{" "}
        <Link href="/upload" className="font-medium text-rose-700 underline">
          Add a song
        </Link>
        .
      </p>
    </>
  );
}
