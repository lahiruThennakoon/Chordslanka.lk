import { boolean, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { sourceBadgeEnum, submissionStatusEnum } from "./enums";
import { songs } from "./songs";

export const submissions = pgTable("submissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  artistName: text("artist_name").notNull(),
  contributorName: text("contributor_name").notNull(),
  status: submissionStatusEnum("status").notNull().default("pending"),
  sourceBadge: sourceBadgeEnum("source_badge").notNull(),
  songId: uuid("song_id").references(() => songs.id, { onDelete: "set null" }),
  duplicateWarningAck: boolean("duplicate_warning_ack").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});