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

export const MESSAGE_TOPICS = ["general", "rights", "advertising", "privacy"] as const;
export type MessageTopic = (typeof MESSAGE_TOPICS)[number];

/** A visitor writing to the people who run the site: questions, removal requests, advertisers. */
export const siteMessages = pgTable(
  "site_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    topic: text("topic").$type<MessageTopic>().notNull().default("general"),
    message: text("message").notNull(),
    senderName: text("sender_name"),
    senderEmail: text("sender_email"),
    status: text("status").$type<InboxStatus>().notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("site_messages_status_idx").on(table.status, table.createdAt)],
);
