import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/** File payload stored in Neon Postgres (M0); keys match submission_files.storage_key */
export const blobObjects = pgTable("blob_objects", {
  key: text("key").primaryKey(),
  dataBase64: text("data_base64").notNull(),
  contentType: text("content_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});