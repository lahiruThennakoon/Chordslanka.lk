"use server";

import { getDb } from "@/db";
import { listArtists, type ArtistSummary } from "@/server/queries/catalog";

/** Every artist with a published song, for the search box to filter in the browser. */
export async function listArtistsAction(): Promise<ArtistSummary[]> {
  return listArtists(getDb());
}
