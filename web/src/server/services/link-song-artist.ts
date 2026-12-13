import { and, eq } from "drizzle-orm";
import type { Db } from "@/db";
import { persons, songPersons } from "@/db/schema";
import { normalizeName } from "@/lib/normalize-name";

/** Attach a song to its artist, creating the artist on first use. */
export async function linkSongArtist(
  db: Db,
  songId: string,
  artistName: string,
): Promise<void> {
  const normalized = normalizeName(artistName);
  const existingArtistRows = await db
    .select()
    .from(persons)
    .where(
      and(eq(persons.normalizedName, normalized), eq(persons.role, "artist")),
    )
    .limit(1);
  const existingArtist = existingArtistRows[0];

  let personId: string;
  if (!existingArtist) {
    const [created] = await db
      .insert(persons)
      .values({
        displayName: artistName.trim(),
        normalizedName: normalized,
        role: "artist",
        songCount: 1,
      })
      .returning({ id: persons.id });
    personId = created.id;
  } else {
    await db
      .update(persons)
      .set({ songCount: existingArtist.songCount + 1 })
      .where(eq(persons.id, existingArtist.id));
    personId = existingArtist.id;
  }

  await db.insert(songPersons).values({
    songId,
    personId,
    role: "artist",
  });
}
