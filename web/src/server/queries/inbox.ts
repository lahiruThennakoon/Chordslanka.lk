import { desc, eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { songFeedback, songRequests, songs } from "@/db/schema";

const LIMIT = 200;

export async function listOpenSongRequests(db: Db) {
  return db
    .select()
    .from(songRequests)
    .where(eq(songRequests.status, "open"))
    .orderBy(desc(songRequests.createdAt))
    .limit(LIMIT);
}

export async function listOpenSongFeedback(db: Db) {
  return db
    .select({
      id: songFeedback.id,
      songId: songFeedback.songId,
      songTitle: songs.title,
      message: songFeedback.message,
      reporterName: songFeedback.reporterName,
      createdAt: songFeedback.createdAt,
    })
    .from(songFeedback)
    .innerJoin(songs, eq(songs.id, songFeedback.songId))
    .where(eq(songFeedback.status, "open"))
    .orderBy(desc(songFeedback.createdAt))
    .limit(LIMIT);
}

export async function countOpenInbox(db: Db): Promise<{ requests: number; feedback: number }> {
  const [requests, feedback] = await Promise.all([
    db.select({ total: sql<number>`count(*)::int` }).from(songRequests).where(eq(songRequests.status, "open")),
    db.select({ total: sql<number>`count(*)::int` }).from(songFeedback).where(eq(songFeedback.status, "open")),
  ]);
  return { requests: requests[0]?.total ?? 0, feedback: feedback[0]?.total ?? 0 };
}
