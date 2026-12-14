import { sql } from "drizzle-orm";
import type { Db } from "@/db";
import { withDbRetry } from "@/server/db-retry";

/**
 * Count one more use under a key and say how many there have now been this
 * hour and today. It is a single statement, so many requests arriving at the
 * same moment are each counted: none can slip past by reading the old number.
 */
export async function bumpCounter(db: Db, keyHash: string): Promise<{ hourCount: number; dayCount: number }> {
  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  now.setMinutes(0, 0, 0);
  const hour = now.toISOString();

  // A dropped connection is tried again: a limiter that fails must not take the feature down with it.
  const result = (await withDbRetry(() => db.execute(sql`
    insert into upload_rate_limits as r (ip_hash, hour_window, hour_count, day_window, day_count)
    values (${keyHash}, ${hour}::timestamptz, 1, ${day}::date, 1)
    on conflict (ip_hash) do update set
      hour_count = case when r.hour_window = excluded.hour_window then r.hour_count + 1 else 1 end,
      hour_window = excluded.hour_window,
      day_count = case when r.day_window = excluded.day_window then r.day_count + 1 else 1 end,
      day_window = excluded.day_window
    returning hour_count, day_count
  `))) as unknown as { rows: { hour_count: number; day_count: number }[] };
  const row = result.rows[0];
  return { hourCount: Number(row?.hour_count ?? 1), dayCount: Number(row?.day_count ?? 1) };
}

/** Forget counters nobody has touched since before yesterday. */
export async function purgeStaleCounters(db: Db): Promise<void> {
  await db.execute(sql`delete from upload_rate_limits where day_window < current_date - 1`);
}
