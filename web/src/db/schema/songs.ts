import {
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { songSourceEnum, songStatusEnum } from "./enums";

export const defaultContentJson = { version: 1, lines: [] } as const;

export const songs = pgTable("songs", {
  id: uuid("id").defaultRandom().primaryKey(),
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
});