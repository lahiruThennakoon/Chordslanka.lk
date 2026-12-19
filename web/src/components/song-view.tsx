import Link from "next/link";
import { AdSlot } from "@/components/site/ad-slot";
import { ReportSongForm } from "@/components/site/inbox-forms";
import { SectionHeading } from "@/components/site/site-shell";
import { SongActions, ViewPing } from "@/components/site/song-actions";
import { SetlistBar } from "@/components/site/setlist-bar";
import { SongGrid } from "@/components/site/song-list";
import { Avatar, KeyBadge } from "@/components/site/tiles";
import { SongSheet } from "@/components/song-sheet";
import { capoView } from "@/lib/capo";
import type { SongLine } from "@/lib/song-content";
import type { SongCard } from "@/server/queries/catalog";

export type SongViewProps = {
  id: string;
  title: string;
  artistName: string | null;
  artistId: string | null;
  artistPhotoUrl?: string | null;
  keySignature: string | null;
  beat?: string | null;
  capo?: number | null;
  contributorName: string | null;
  lines: SongLine[];
  moreByArtist: SongCard[];
  similar: SongCard[];
};

/** The public song page, kept apart from the data loading so it can be previewed. */
export function SongView({
  id,
  title,
  artistName,
  artistId,
  artistPhotoUrl,
  keySignature,
  beat,
  capo,
  contributorName,
  lines,
  moreByArtist,
  similar,
}: SongViewProps) {
  return (
    <>
      <ViewPing songId={id} />
      <div className="mx-auto w-full max-w-3xl">
        <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-sm text-zinc-500 print:hidden">
          <Link href="/songs" className="hover:text-rose-700">
            Songs
          </Link>
          {artistName && artistId ? (
            <>
              <span aria-hidden>/</span>
              <Link href={`/artists/${artistId}`} className="font-lyric hover:text-rose-700">
                {artistName}
              </Link>
            </>
          ) : null}
        </nav>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <span className="print:hidden">
              {/* The key the song sounds in, matching the page's no-capo opening. */}
              <KeyBadge
                keySignature={
                  keySignature ? capoView(keySignature, capo && capo > 0 ? capo : 0, 0, 0).soundingKey : null
                }
                size="lg"
              />
            </span>
            <div className="min-w-0">
              <h1 className="font-lyric text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                {title}
              </h1>
              <p className="mt-2 flex items-center gap-2 font-lyric text-lg text-zinc-600">
                {artistName && artistId ? (
                  <Link
                    href={`/artists/${artistId}`}
                    className="flex items-center gap-2 hover:text-rose-700"
                  >
                    <span className="print:hidden">
                      <Avatar name={artistName} photoUrl={artistPhotoUrl} size="sm" />
                    </span>
                    {artistName}
                  </Link>
                ) : (
                  (artistName ?? "Unknown artist")
                )}
              </p>
            </div>
          </div>
          <SongActions song={{ id, title, artist: artistName }} />
        </div>

        <AdSlot place="songTop" />

        {lines.length === 0 ? (
          <p className="mt-8 rounded-xl border border-zinc-200 bg-white p-8 text-sm text-zinc-500">
            Chord sheet coming soon.
          </p>
        ) : (
          <SongSheet
            lines={lines}
            keySignature={keySignature}
            beat={beat ?? null}
            capo={capo ?? null}
          />
        )}

        <div className="mt-6 flex flex-wrap items-start justify-between gap-x-8 gap-y-3 text-sm text-zinc-500 print:hidden">
          {contributorName ? (
            <p>
              Contributed by{" "}
              <Link
                href={`/contributors/${encodeURIComponent(contributorName.trim())}`}
                className="font-medium text-zinc-700 hover:text-rose-700 hover:underline"
              >
                {contributorName}
              </Link>
            </p>
          ) : (
            <span />
          )}
          <details className="group w-full sm:w-auto sm:max-w-md sm:flex-1">
            <summary className="cursor-pointer list-none font-medium text-zinc-700 hover:text-rose-700 sm:text-right [&::-webkit-details-marker]:hidden">
              Spotted a wrong chord or word?
            </summary>
            <div className="mt-3 rounded-xl border border-zinc-200 bg-white p-4 text-zinc-900">
              <ReportSongForm songId={id} />
            </div>
          </details>
        </div>
        <AdSlot place="songEnd" />
      </div>

      {moreByArtist.length > 0 || similar.length > 0 ? (
        <div className="mt-14 space-y-10 border-t border-zinc-200 pt-10 print:hidden">
          {moreByArtist.length > 0 ? (
            <section>
              <SectionHeading
                title={`More by ${artistName ?? "this artist"}`}
                href={artistId ? `/artists/${artistId}` : undefined}
                linkLabel="All songs"
              />
              <SongGrid songs={moreByArtist} />
            </section>
          ) : null}
          {similar.length > 0 ? (
            <section>
              <SectionHeading title="Songs with the same chords" />
              <p className="-mt-2 mb-3 text-sm text-zinc-600">
                If you can play this one, these use the same changes.
              </p>
              <SongGrid songs={similar} />
            </section>
          ) : null}
        </div>
      ) : null}
      <SetlistBar songId={id} />
    </>
  );
}
