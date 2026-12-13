import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { PageHeading } from "@/components/site/site-shell";
import { SongRows } from "@/components/site/song-list";
import { listSongsByContributor } from "@/server/queries/catalog";

export const instant = false;

type PageProps = { params: Promise<{ name: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { name } = await params;
  return { title: `Songs contributed by ${decodeURIComponent(name)}` };
}

export default async function ContributorPage({ params }: PageProps) {
  const { name: rawName } = await params;
  const name = decodeURIComponent(rawName);
  const songs = await listSongsByContributor(getDb(), name);
  if (songs.length === 0) notFound();

  return (
    <>
      <p className="mb-3 text-sm text-zinc-500">
        <Link href="/contributors" className="hover:text-rose-700">
          Contributors
        </Link>{" "}
        <span aria-hidden>/</span> {name}
      </p>
      <PageHeading
        title={name}
        lead={`Contributed ${songs.length} ${songs.length === 1 ? "song" : "songs"}.`}
      />
      <SongRows songs={songs} />
    </>
  );
}
