import { index, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { songs } from "./songs";

/**
 * People with an account on the public site. Kept apart from the admin
 * sign-in on purpose: holding a member session opens nothing under /admin.
 */
export const members = pgTable("members", {
  id: uuid("id").defaultRandom().primaryKey(),
  /** Lower-cased; the sign-in name. */
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** A signed-in browser. Only a hash of its token is stored. */
export const memberSessions = pgTable(
  "member_sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    memberId: uuid("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("member_sessions_member_idx").on(table.memberId)],
);

export const memberFavorites = pgTable(
  "member_favorites",
  {
    memberId: uuid("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    songId: uuid("song_id")
      .notNull()
      .references(() => songs.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ name: "member_favorites_pk", columns: [table.memberId, table.songId] })],
);
