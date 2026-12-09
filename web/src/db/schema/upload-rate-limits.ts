import { date, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const uploadRateLimits = pgTable("upload_rate_limits", {
  ipHash: text("ip_hash").primaryKey(),
  hourWindow: timestamp("hour_window", { withTimezone: true }).notNull(),
  hourCount: integer("hour_count").notNull().default(0),
  dayWindow: date("day_window").notNull(),
  dayCount: integer("day_count").notNull().default(0),
});