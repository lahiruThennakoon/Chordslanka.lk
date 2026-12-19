import type { Metadata } from "next";
import { AdSlot } from "@/components/site/ad-slot";
import { EmptyState, PageHeading } from "@/components/site/site-shell";
import { SongRows } from "@/components/site/song-list";
import { getRecentSongs } from "@/server/queries/cached";

export const metadata: Metadata = {
  title: "Recently added",
  description: "The newest Sinhala song chord sheets on Chordslanka.",
};

export default async function NewPage() {
  const songs = await getRecentSongs();
  return (
    <>
      <PageHeading eyebrow="Fresh" title="Recently added" lead="The latest 50 sheets, newest first." />
      {songs.length === 0 ? <EmptyState>No songs yet.</EmptyState> : <SongRows songs={songs} />}
      <AdSlot place="list" />
    </>
  );
}
