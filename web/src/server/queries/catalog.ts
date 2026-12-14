import { and, desc, eq, ilike, ne, or, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { persons, songPersons, songs } from "@/db/schema";
import { escapeIlikePattern, normalizeSearchQuery, toIlikeContains } from "@/lib/search-query";

/** What every list of songs shows: enough to pick one, nothing more. */
export type SongCard = {
  id: string;
  title: string;
  artistDisplayName: string | null;
  keySignature: string | null;
  beat: string | null;
  /** The capo the sheet was written with; the key above is the shapes' key. */
  capo: number | null;
};

const card = {
  id: songs.id,
  title: songs.title,
  artistDisplayName: songs.artistDisplayName,
  keySignature: songs.keySignature,
  beat: songs.beat,
  capo: songs.capo,
};

const published = eq(songs.status, "published");

/** Rows from a raw query, whichever shape the driver returns them in. */
function rowsOf<T>(result: unknown): T[] {
  const maybe = result as { rows?: T[] };
  return maybe.rows ?? (result as T[]);
}

export async function listRecentSongs(db: Db, limit = 12): Promise<SongCard[]> {
  return db.select(card).from(songs).where(published).orderBy(desc(songs.createdAt)).limit(limit);
}

export type RankedSong = SongCard & { views: number };

/**
 * Most played over the last days. Songs nobody opened in that window follow,
 * by all-time plays, so the list is never empty on a quiet week.
 */
export async function listTopSongs(db: Db, options: { days?: number; limit?: number } = {}): Promise<RankedSong[]> {
  const days = options.days ?? 7;
  const limit = options.limit ?? 20;
  const result = await db.execute(sql`
    select s.id, s.title, s.artist_display_name as "artistDisplayName",
           s.key_signature as "keySignature", s.beat, s.capo,
           coalesce(v.views, 0)::int as views
    from songs s
    left join (
      select song_id, sum(views) as views
      from song_daily_views
      where day > current_date - ${days}::int
      group by song_id
    ) v on v.song_id = s.id
    where s.status = 'published'
    order by coalesce(v.views, 0) desc, s.view_count desc, s.created_at desc
    limit ${limit}
  `);
  return rowsOf<RankedSong>(result);
}

/** The first character of a title as a browsing bucket: A–Z, or "#" for the rest. */
export const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", "#"] as const;

const letterOf = (column: unknown) =>
  sql<string>`case when upper(left(trim(${column}), 1)) between 'A' and 'Z' then upper(left(trim(${column}), 1)) else '#' end`;

export async function countSongsByLetter(db: Db): Promise<Record<string, number>> {
  const letter = letterOf(songs.title);
  const rows = await db
    .select({ letter, total: sql<number>`count(*)::int` })
    .from(songs)
    .where(published)
    .groupBy(letter);
  return Object.fromEntries(rows.map((row) => [row.letter, row.total]));
}

export async function listSongsByLetter(db: Db, letter: string, limit = 100, offset = 0): Promise<SongCard[]> {
  return db
    .select(card)
    .from(songs)
    .where(and(published, sql`${letterOf(songs.title)} = ${letter}`))
    .orderBy(sql`lower(${songs.title})`, songs.id)
    .limit(limit)
    .offset(offset);
}

export type ArtistSummary = { id: string; name: string; songs: number; photoUrl: string | null };

/** Artists with at least one published song, counted live so the number is never stale. */
export async function listArtists(db: Db, namePattern?: string): Promise<ArtistSummary[]> {
  return db
    .select({
      id: persons.id,
      name: persons.displayName,
      songs: sql<number>`count(${songs.id})::int`,
      photoUrl: persons.photoUrl,
    })
    .from(persons)
    .innerJoin(songPersons, eq(songPersons.personId, persons.id))
    .innerJoin(songs, and(eq(songs.id, songPersons.songId), published))
    .where(and(eq(persons.role, "artist"), namePattern ? ilike(persons.displayName, namePattern) : undefined))
    .groupBy(persons.id, persons.displayName)
    .orderBy(sql`lower(${persons.displayName})`);
}

export async function listTopArtists(db: Db, options: { days?: number; limit?: number } = {}): Promise<ArtistSummary[]> {
  const days = options.days ?? 7;
  const limit = options.limit ?? 8;
  const result = await db.execute(sql`
    select p.id, p.display_name as name, count(distinct s.id)::int as songs, p.photo_url as "photoUrl"
    from persons p
    join song_persons sp on sp.person_id = p.id
    join songs s on s.id = sp.song_id and s.status = 'published'
    left join song_daily_views v on v.song_id = s.id and v.day > current_date - ${days}::int
    where p.role = 'artist'
    group by p.id, p.display_name
    order by coalesce(sum(v.views), 0) desc, count(distinct s.id) desc, lower(p.display_name)
    limit ${limit}
  `);
  return rowsOf<ArtistSummary>(result);
}

export type ArtistProfile = {
  id: string;
  name: string;
  photoUrl: string | null;
  photoCredit: string | null;
  photoSourceUrl: string | null;
};

export async function getArtist(db: Db, artistId: string): Promise<ArtistProfile | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(artistId)) return null;
  const rows = await db
    .select({
      id: persons.id,
      name: persons.displayName,
      photoUrl: persons.photoUrl,
      photoCredit: persons.photoCredit,
      photoSourceUrl: persons.photoSourceUrl,
    })
    .from(persons)
    .where(and(eq(persons.id, artistId), eq(persons.role, "artist")))
    .limit(1);
  return rows[0] ?? null;
}

export async function listSongsByArtist(db: Db, artistId: string): Promise<RankedSong[]> {
  return db
    .select({ ...card, views: songs.viewCount })
    .from(songs)
    .innerJoin(songPersons, eq(songPersons.songId, songs.id))
    .where(and(published, eq(songPersons.personId, artistId)))
    .orderBy(sql`lower(${songs.title})`);
}

/** The artist page a song's byline links to. */
export async function getSongArtist(db: Db, songId: string): Promise<{ id: string; photoUrl: string | null } | null> {
  const rows = await db
    .select({ id: persons.id, photoUrl: persons.photoUrl })
    .from(songPersons)
    .innerJoin(persons, eq(persons.id, songPersons.personId))
    .where(and(eq(songPersons.songId, songId), eq(songPersons.role, "artist")))
    .limit(1);
  return rows[0] ?? null;
}

export async function listMoreByArtist(db: Db, artistId: string, excludeSongId: string, limit = 6): Promise<SongCard[]> {
  return db
    .select(card)
    .from(songs)
    .innerJoin(songPersons, eq(songPersons.songId, songs.id))
    .where(and(published, eq(songPersons.personId, artistId), ne(songs.id, excludeSongId)))
    .orderBy(desc(songs.viewCount), sql`lower(${songs.title})`)
    .limit(limit);
}

export type SimilarSong = SongCard & { shared: number };

/**
 * Songs built from the same changes. Chords are stored key-independent, so a
 * song in D and one in G that both go I–IV–V match. At least two shared chords
 * are needed; one in common is true of almost any pair.
 */
export async function listSimilarSongs(db: Db, songId: string, chords: string[], limit = 6): Promise<SimilarSong[]> {
  if (chords.length < 2) return [];
  const mine = sql`array[${sql.join(chords.map((chord) => sql`${chord}`), sql`, `)}]::text[]`;
  const result = await db.execute(sql`
    select s.id, s.title, s.artist_display_name as "artistDisplayName",
           s.key_signature as "keySignature", s.beat, s.capo, m.shared::int as shared
    from songs s
    cross join lateral (
      select count(*) as shared from unnest(s.chords) c where c = any(${mine})
    ) m
    where s.status = 'published' and s.id <> ${songId} and m.shared >= 2
    order by m.shared::float / (cardinality(s.chords) + ${chords.length} - m.shared) desc, s.view_count desc
    limit ${limit}
  `);
  return rowsOf<SimilarSong>(result);
}

export type ContributorSummary = { name: string; songs: number };

export async function listContributors(db: Db): Promise<ContributorSummary[]> {
  const name = sql<string>`trim(${songs.contributorName})`;
  return db
    .select({ name, songs: sql<number>`count(*)::int` })
    .from(songs)
    .where(and(published, sql`trim(coalesce(${songs.contributorName}, '')) <> ''`))
    .groupBy(name)
    .orderBy(sql`count(*) desc`, sql`lower(trim(${songs.contributorName}))`);
}

export async function listSongsByContributor(db: Db, name: string, limit = 100, offset = 0): Promise<SongCard[]> {
  return db
    .select(card)
    .from(songs)
    .where(and(published, sql`lower(trim(${songs.contributorName})) = ${name.trim().toLowerCase()}`))
    .orderBy(sql`lower(${songs.title})`, songs.id)
    .limit(limit)
    .offset(offset);
}

export async function countSongsByContributor(db: Db, name: string): Promise<number> {
  const rows = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(songs)
    .where(and(published, sql`lower(trim(${songs.contributorName})) = ${name.trim().toLowerCase()}`));
  return rows[0]?.total ?? 0;
}

export type SearchHit = SongCard & {
  /** The lyric line that matched, when the title and artist did not. */
  lyricLine: string | null;
};

export type SearchResults = { songs: SearchHit[]; artists: ArtistSummary[] };

const MAX_SEARCH_RESULTS = 50;

/** Search titles, artists and lyrics. Title matches come first, lyric matches last. */
export async function searchCatalog(db: Db, rawQuery: string): Promise<SearchResults> {
  const query = normalizeSearchQuery(rawQuery);
  if (!query) return { songs: [], artists: [] };
  const pattern = toIlikeContains(query);
  const needle = query.toLowerCase();

  const [songRows, artistRows] = await Promise.all([
    db
      .select({
        ...card,
        searchText: songs.searchText,
        rank: sql<number>`case
          when ${songs.title} ilike ${pattern} then 0
          when ${songs.artistDisplayName} ilike ${pattern} then 1
          else 2 end`,
      })
      .from(songs)
      .where(
        and(
          published,
          or(
            ilike(songs.title, pattern),
            ilike(songs.artistDisplayName, pattern),
            ilike(songs.searchText, pattern),
          ),
        ),
      )
      // Title matches first, then artist, then lyrics; the cut-off at the limit must follow the same order.
      .orderBy(
        sql`case
          when ${songs.title} ilike ${pattern} then 0
          when ${songs.artistDisplayName} ilike ${pattern} then 1
          else 2 end`,
        desc(songs.viewCount),
        sql`lower(${songs.title})`,
      )
      .limit(MAX_SEARCH_RESULTS),
    listArtists(db, pattern),
  ]);

  return {
    songs: songRows
      .sort((a, b) => a.rank - b.rank)
      .map(({ searchText, rank, ...song }) => ({
        ...song,
        lyricLine:
          rank === 2
            ? (searchText.split("\n").find((line) => line.includes(needle)) ?? null)
            : null,
      })),
    artists: artistRows.slice(0, 12),
  };
}

/** Count one play. Called from the browser, never during rendering, so crawlers and prerenders do not count. */
export async function recordSongView(db: Db, songId: string): Promise<void> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(songId)) return;
  // One statement, one trip to the database: the song's total and today's tally together.
  await db.execute(sql`
    with bumped as (
      update songs set view_count = view_count + 1
      where id = ${songId} and status = 'published'
      returning id
    )
    insert into song_daily_views (song_id, day, views)
    select id, current_date, 1 from bumped
    on conflict (song_id, day) do update set views = song_daily_views.views + 1
  `);
}

export async function listSitemapEntries(db: Db): Promise<{ songs: { id: string; updatedAt: Date }[]; artists: { id: string }[] }> {
  const [songRows, artistRows] = await Promise.all([
    db.select({ id: songs.id, updatedAt: songs.updatedAt }).from(songs).where(published).orderBy(desc(songs.updatedAt)).limit(40000),
    listArtists(db),
  ]);
  return { songs: songRows, artists: artistRows.map((artist) => ({ id: artist.id })) };
}

export async function getCatalogCounts(db: Db): Promise<{ songs: number; artists: number }> {
  // Both numbers in one trip, counted by the database instead of fetching every artist to count them here.
  const result = await db.execute(sql`
    select
      (select count(*) from songs where status = 'published')::int as songs,
      (select count(distinct sp.person_id)
         from song_persons sp
         join songs s on s.id = sp.song_id and s.status = 'published'
         join persons p on p.id = sp.person_id and p.role = 'artist')::int as artists
  `);
  const row = rowsOf<{ songs: number; artists: number }>(result)[0];
  return { songs: row?.songs ?? 0, artists: row?.artists ?? 0 };
}

/**
 * Songs for the search box on the song index: every word typed must be in the
 * title or the artist. Titles that start with the query come first.
 */
export async function searchSongTitles(db: Db, rawQuery: string, limit = 40): Promise<SongCard[]> {
  const query = normalizeSearchQuery(rawQuery);
  if (!query) return [];
  const words = query.split(/\s+/).filter(Boolean).slice(0, 6);
  const prefix = `${escapeIlikePattern(query)}%`;
  return db
    .select(card)
    .from(songs)
    .where(
      and(
        published,
        ...words.map((word) =>
          or(ilike(songs.title, toIlikeContains(word)), ilike(songs.artistDisplayName, toIlikeContains(word))),
        ),
      ),
    )
    .orderBy(
      sql`case when ${songs.title} ilike ${prefix} then 0 when ${songs.title} ilike ${toIlikeContains(query)} then 1 else 2 end`,
      desc(songs.viewCount),
      sql`lower(${songs.title})`,
    )
    .limit(limit);
}
