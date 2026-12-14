import { sql } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getDb } from "@/db";
import { withDbRetry } from "@/server/db-retry";
import { ArtistPhotoRow, type AdminArtist } from "./_components/artist-photo-row";

export const instant = false;

const PER_PAGE = 60;

type PageProps = { searchParams: Promise<{ q?: string; show?: string }> };

export default async function AdminArtistsPage({ searchParams }: PageProps) {
  const session = await auth();
  if (!session?.user) redirect("/admin/signin");

  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 80);
  const all = params.show === "all";
  const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;

  const [list, totals] = await Promise.all([
    withDbRetry(() =>
      getDb().execute(sql`
        select p.id, p.display_name as name, p.photo_url as "photoUrl", p.photo_credit as "photoCredit",
               count(s.id)::int as songs
        from persons p
        left join song_persons sp on sp.person_id = p.id
        left join songs s on s.id = sp.song_id and s.status = 'published'
        where p.role = 'artist'
          and (${q === ""}::boolean or p.display_name ilike ${pattern})
          and (${all}::boolean or p.photo_url is null)
        group by p.id
        having count(s.id) > 0
        order by count(s.id) desc, lower(p.display_name)
        limit ${PER_PAGE}
      `),
    ),
    withDbRetry(() =>
      getDb().execute(sql`
        select count(*)::int as artists, count(p.photo_url)::int as "withPhoto"
        from persons p
        where p.role = 'artist' and exists (
          select 1 from song_persons sp join songs s on s.id = sp.song_id and s.status = 'published'
          where sp.person_id = p.id
        )
      `),
    ),
  ]);
  const artists = list.rows as AdminArtist[];
  const { artists: total, withPhoto } = totals.rows[0] as { artists: number; withPhoto: number };
  const tab = (show: "missing" | "all") =>
    `/admin/artists?${new URLSearchParams({ ...(q ? { q } : {}), ...(show === "all" ? { show } : {}) })}`;
  const tabClass = (active: boolean) =>
    `rounded-md px-3 py-2 text-sm ${active ? "bg-zinc-900 text-white" : "border border-zinc-300 bg-white hover:bg-zinc-100"}`;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Artist photos</h1>
        <p className="text-sm text-zinc-600">
          {withPhoto} of {total} artists have a photo. Artists with the most songs come first.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <form action="/admin/artists" className="flex min-w-0 flex-1 basis-64 gap-2">
          {all ? <input type="hidden" name="show" value="all" /> : null}
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Find an artist by name"
            aria-label="Find an artist by name"
            className="h-10 min-w-0 flex-1 rounded-md border border-zinc-300 bg-white px-3 text-sm"
          />
          <button type="submit" className="h-10 rounded-md bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800">
            Find
          </button>
        </form>
        <Link href={tab("missing")} className={tabClass(!all)}>
          No photo yet
        </Link>
        <Link href={tab("all")} className={tabClass(all)}>
          All
        </Link>
      </div>

      <p className="rounded-md border border-zinc-200 bg-white px-4 py-3 text-xs text-zinc-600">
        Only upload photos you took yourself or have permission to use. JPEG, PNG or WebP; the picture is cut to a
        square from the top, so a head-and-shoulders portrait works best.
      </p>

      {artists.length === 0 ? (
        <p className="rounded-md border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
          {q ? "No artist matches that name." : "Every artist has a photo."}
        </p>
      ) : (
        <ul className="divide-y divide-zinc-100 rounded-md border border-zinc-200 bg-white">
          {artists.map((artist) => (
            <ArtistPhotoRow key={artist.id} artist={artist} />
          ))}
        </ul>
      )}
      {artists.length === PER_PAGE ? (
        <p className="text-xs text-zinc-500">Showing the first {PER_PAGE}. Search by name to find others.</p>
      ) : null}
    </div>
  );
}
