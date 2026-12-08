import { integer, pgTable, text, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { personRoleEnum } from "./enums";

export const persons = pgTable(
  "persons",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    displayName: text("display_name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    role: personRoleEnum("role").notNull(),
    songCount: integer("song_count").notNull().default(0),
  },
  (table) => [
    uniqueIndex("persons_normalized_role_uidx").on(
      table.normalizedName,
      table.role,
    ),
  ],
);