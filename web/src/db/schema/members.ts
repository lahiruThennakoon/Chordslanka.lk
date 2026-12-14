import { sql } from "drizzle-orm";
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
  /** Google's own id for this person, once they have signed in with Google. */
  googleSub: text("google_sub").unique("members_google_sub_uidx"),
  /** When the member proved the address is theirs: by a link, a password reset, or Google. */
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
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

/** A member's own grouping of favourites. The id is made in the browser, so it is not trusted to be theirs. */
export const memberCategories = pgTable(
  "member_categories",
  {
    id: uuid("id").primaryKey(),
    memberId: uuid("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("member_categories_member_idx").on(table.memberId)],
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
    categoryId: uuid("category_id").references(() => memberCategories.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ name: "member_favorites_pk", columns: [table.memberId, table.songId] }),
    index("member_favorites_song_idx").on(table.songId),
    index("member_favorites_category_idx").on(table.categoryId).where(sql`category_id IS NOT NULL`),
  ],
);

/** A link sent by email that lets its holder choose a new password, once, for a short while. Only its hash is kept. */
export const memberPasswordResets = pgTable(
  "member_password_resets",
  {
    tokenHash: text("token_hash").primaryKey(),
    memberId: uuid("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("member_password_resets_member_idx").on(table.memberId)],
);

/** A link sent by email that confirms the address belongs to the member. Only its hash is kept. */
export const memberEmailVerifications = pgTable(
  "member_email_verifications",
  {
    tokenHash: text("token_hash").primaryKey(),
    memberId: uuid("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("member_email_verifications_member_idx").on(table.memberId)],
);
