import type { Metadata } from "next";
import { getDb } from "@/db";
import { EmptyState, PageHeading } from "@/components/site/site-shell";
import { SongRows } from "@/components/site/song-list";
import { listRecentSongs } from "@/server/queries/catalog";

export const instant = false;

export const metadata: Metadata = {
  title: "Recently added",
  description: "The newest Sinhala song chord sheets on Chordslanka.",
};

export default async function NewPage() {
  const songs = await listRecentSongs(getDb(), 50);
  return (
    <>
      <PageHeading eyebrow="Fresh" title="Recently added" lead="The latest 50 sheets, newest first." />
      {songs.length === 0 ? <EmptyState>No songs yet.</EmptyState> : <SongRows songs={songs} />}
    </>
  );
}
