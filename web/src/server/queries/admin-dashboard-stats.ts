import { count, eq } from "drizzle-orm";
import type { Db } from "@/db";
import { songs, submissions } from "@/db/schema";

export type AdminDashboardStats = {
  pendingSubmissions: number;
  totalSongs: number;
  publishedSongs: number;
  draftSongs: number;
  hiddenSongs: number;
  removedSongs: number;
};

export async function getAdminDashboardStats(db: Db): Promise<AdminDashboardStats> {
  const [pendingRow] = await db
    .select({ n: count() })
    .from(submissions)
    .where(eq(submissions.status, "pending"));

  const statusRows = await db
    .select({ status: songs.status, n: count() })
    .from(songs)
    .groupBy(songs.status);

  const byStatus = Object.fromEntries(
    statusRows.map((r) => [r.status, Number(r.n)]),
  ) as Record<string, number>;

  const totalSongs = statusRows.reduce((sum, r) => sum + Number(r.n), 0);

  return {
    pendingSubmissions: Number(pendingRow?.n ?? 0),
    totalSongs,
    publishedSongs: byStatus.published ?? 0,
    draftSongs: byStatus.draft ?? 0,
    hiddenSongs: byStatus.hidden ?? 0,
    removedSongs: byStatus.removed ?? 0,
  };
}