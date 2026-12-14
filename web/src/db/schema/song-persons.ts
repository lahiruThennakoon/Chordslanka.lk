import { index, pgTable, primaryKey, uuid } from "drizzle-orm/pg-core";
import { personRoleEnum } from "./enums";
import { persons } from "./persons";
import { songs } from "./songs";

export const songPersons = pgTable(
  "song_persons",
  {
    songId: uuid("song_id")
      .notNull()
      .references(() => songs.id, { onDelete: "cascade" }),
    personId: uuid("person_id")
      .notNull()
      .references(() => persons.id, { onDelete: "cascade" }),
    role: personRoleEnum("role").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.songId, table.personId, table.role] }),
    index("song_persons_person_idx").on(table.personId, table.songId),
  ],
);