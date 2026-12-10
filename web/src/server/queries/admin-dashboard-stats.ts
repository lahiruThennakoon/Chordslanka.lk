import { count, desc, eq } from "drizzle-orm";
import type { Db } from "@/db";
import { extractionJobs, songs, submissions } from "@/db/schema";
import {
  getLegacyDailyCap,
  countLegacyProcessedToday,
} from "@/server/services/legacy-extraction";

export type TopArtistRow = {
  name: string;
  publishedCount: number;
};

export type AdminDashboardStats = {
  pendingSubmissions: number;
  pendingPublic: number;
  pendingLegacy: number;
  totalSongs: number;
  publishedSongs: number;
  draftSongs: number;
  hiddenSongs: number;
  removedSongs: number;
  songsPublicSource: number;
  songsLegacySource: number;
  legacyExtractionQueued: number;
  legacyExtractionFailed: number;
  legacyProcessedToday: number;
  legacyDailyCap: number;
  topArtists: TopArtistRow[];
};

export async function getAdminDashboardStats(
  db: Db,
): Promise<AdminDashboardStats> {
  const [pendingRow] = await db
    .select({ n: count() })
    .from(submissions)
    .where(eq(submissions.status, "pending"));

  const pendingBySource = await db
    .select({ sourceBadge: submissions.sourceBadge, n: count() })
    .from(submissions)
    .where(eq(submissions.status, "pending"))
    .groupBy(submissions.sourceBadge);

  const pendingMap = Object.fromEntries(
    pendingBySource.map((r) => [r.sourceBadge, Number(r.n)]),
  );

  const statusRows = await db
    .select({ status: songs.status, n: count() })
    .from(songs)
    .groupBy(songs.status);

  const byStatus = Object.fromEntries(
    statusRows.map((r) => [r.status, Number(r.n)]),
  ) as Record<string, number>;

  const sourceRows = await db
    .select({ source: songs.source, n: count() })
    .from(songs)
    .groupBy(songs.source);

  const bySource = Object.fromEntries(
    sourceRows.map((r) => [r.source, Number(r.n)]),
  );

  const [queuedRow] = await db
    .select({ n: count() })
    .from(extractionJobs)
    .where(eq(extractionJobs.status, "queued"));

  const failedRows = await db
    .select({ n: count() })
    .from(extractionJobs)
    .where(eq(extractionJobs.status, "failed"));

  const topArtistRows = await db
    .select({
      name: songs.artistDisplayName,
      publishedCount: count(),
    })
    .from(songs)
    .where(eq(songs.status, "published"))
    .groupBy(songs.artistDisplayName)
    .orderBy(desc(count()))
    .limit(8);

  const totalSongs = statusRows.reduce((sum, r) => sum + Number(r.n), 0);

  return {
    pendingSubmissions: Number(pendingRow?.n ?? 0),
    pendingPublic: pendingMap.public ?? 0,
    pendingLegacy: pendingMap.legacy ?? 0,
    totalSongs,
    publishedSongs: byStatus.published ?? 0,
    draftSongs: byStatus.draft ?? 0,
    hiddenSongs: byStatus.hidden ?? 0,
    removedSongs: byStatus.removed ?? 0,
    songsPublicSource: bySource.public ?? 0,
    songsLegacySource: bySource.legacy ?? 0,
    legacyExtractionQueued: Number(queuedRow?.n ?? 0),
    legacyExtractionFailed: Number(failedRows[0]?.n ?? 0),
    legacyProcessedToday: await countLegacyProcessedToday(db),
    legacyDailyCap: getLegacyDailyCap(),
    topArtists: topArtistRows
      .filter((r) => r.name?.trim())
      .map((r) => ({
        name: r.name!.trim(),
        publishedCount: Number(r.publishedCount),
      })),
  };
}