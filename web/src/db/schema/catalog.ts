import { date, index, integer, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { songs } from "./songs";

/** One row per song per day, so "top this week" is a sum over seven rows. */
export const songDailyViews = pgTable(
  "song_daily_views",
  {
    songId: uuid("song_id")
      .notNull()
      .references(() => songs.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    views: integer("views").notNull().default(0),
  },
  (table) => [
    primaryKey({ name: "song_daily_views_pk", columns: [table.songId, table.day] }),
    index("song_daily_views_day_idx").on(table.day),
  ],
);

export const INBOX_STATUSES = ["open", "done", "dismissed"] as const;
export type InboxStatus = (typeof INBOX_STATUSES)[number];

/** A visitor asking for a song the site does not have. */
export const songRequests = pgTable("song_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  artistName: text("artist_name"),
  note: text("note"),
  requesterName: text("requester_name"),
  status: text("status").$type<InboxStatus>().notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** A visitor reporting a wrong chord or lyric on a song. */
export const songFeedback = pgTable("song_feedback", {
  id: uuid("id").defaultRandom().primaryKey(),
  songId: uuid("song_id")
    .notNull()
    .references(() => songs.id, { onDelete: "cascade" }),
  message: text("message").notNull(),
  reporterName: text("reporter_name"),
  status: text("status").$type<InboxStatus>().notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
