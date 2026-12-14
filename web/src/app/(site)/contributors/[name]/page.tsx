import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { Avatar } from "@/components/site/tiles";
import { Pager, SONGS_PER_PAGE, SongRows, pageOf } from "@/components/site/song-list";
import { countSongsByContributor, listSongsByContributor } from "@/server/queries/catalog";

export const instant = false;

type PageProps = { params: Promise<{ name: string }>; searchParams: Promise<{ page?: string }> };

/** A badly formed address is simply a page that does not exist, not a crash. */
function decodeName(raw: string): string | null {
  try {
    return decodeURIComponent(raw).slice(0, 200);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { name } = await params;
  return { title: `Songs contributed by ${decodeName(name) ?? "…"}` };
}

export default async function ContributorPage({ params, searchParams }: PageProps) {
  const { name: rawName } = await params;
  const name = decodeName(rawName);
  if (name === null) notFound();
  const db = getDb();
  const total = await countSongsByContributor(db, name);
  if (total === 0) notFound();
  // A contributor can have thousands of songs; they are shown a page at a time.
  const { page, pages } = pageOf((await searchParams).page, total);
  const songs = await listSongsByContributor(db, name, SONGS_PER_PAGE, (page - 1) * SONGS_PER_PAGE);

  return (
    <>
      <div className="mb-10 flex flex-wrap items-center gap-5 rounded-3xl border border-zinc-200 bg-white p-6 sm:gap-7 sm:p-8">
        <Avatar name={name} size="xl" />
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-rose-700">
            <Link href="/contributors" className="hover:underline">
              Contributors
            </Link>
          </p>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-tight sm:text-4xl">{name}</h1>
          <p className="mt-2 text-zinc-600">
            Wrote out {total} {total === 1 ? "song" : "songs"} on the site.
          </p>
        </div>
      </div>
      <SongRows songs={songs} />
      <Pager
        page={page}
        pages={pages}
        href={(to) => `/contributors/${encodeURIComponent(name)}${to > 1 ? `?page=${to}` : ""}`}
      />
    </>
  );
}
