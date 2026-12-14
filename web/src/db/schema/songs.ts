import { sql } from "drizzle-orm";
import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { songSourceEnum, songStatusEnum } from "./enums";

export const defaultContentJson = { version: 1, lines: [] } as const;

export const songs = pgTable("songs", {
  id: uuid("id").defaultRandom().primaryKey(),
  /** Identifier on the site a song was imported from, so a re-import updates
   *  the same row instead of adding a second copy. Null for songs typed here. */
  sourceId: text("source_id"),
  title: text("title").notNull(),
  status: songStatusEnum("status").notNull().default("draft"),
  source: songSourceEnum("source").notNull(),
  contributorName: text("contributor_name"),
  artistDisplayName: text("artist_display_name"),
  contentJson: jsonb("content_json")
    .notNull()
    .$defaultFn(() => defaultContentJson),
  keySignature: text("key_signature"),
  /** Time signature as written on a sheet: "4/4", "6/8". */
  beat: text("beat"),
  /** Fret the capo sits on; null or 0 means none. */
  capo: integer("capo"),
  /**
   * The song's distinct chords moved into C, so two songs in different keys
   * that use the same changes compare as equal. Derived on every save.
   */
  chords: text("chords").array().notNull().default([]),
  /** Lower-cased lyrics, for searching by a line of the song. Derived on every save. */
  searchText: text("search_text").notNull().default(""),
  viewCount: integer("view_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
}, (table) => [
  uniqueIndex("songs_source_id_uidx").on(table.sourceId),
  // These exist in the database from the SQL migrations; declared here so a schema sync never drops them.
  index("songs_published_title_lower_idx").on(sql`lower(${table.title})`).where(sql`status = 'published'`),
  index("songs_status_updated_idx").on(table.status, table.updatedAt),
  index("songs_published_created_idx").on(table.createdAt.desc()).where(sql`status = 'published'`),
]);