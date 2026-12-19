import { desc, eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { siteMessages, songFeedback, songRequests, songs } from "@/db/schema";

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

export async function listOpenSiteMessages(db: Db) {
  return db
    .select()
    .from(siteMessages)
    .where(eq(siteMessages.status, "open"))
    .orderBy(desc(siteMessages.createdAt))
    .limit(LIMIT);
}

export async function countOpenInbox(
  db: Db,
): Promise<{ requests: number; feedback: number; messages: number }> {
  const [requests, feedback, messages] = await Promise.all([
    db.select({ total: sql<number>`count(*)::int` }).from(songRequests).where(eq(songRequests.status, "open")),
    db.select({ total: sql<number>`count(*)::int` }).from(songFeedback).where(eq(songFeedback.status, "open")),
    db.select({ total: sql<number>`count(*)::int` }).from(siteMessages).where(eq(siteMessages.status, "open")),
  ]);
  return {
    requests: requests[0]?.total ?? 0,
    feedback: feedback[0]?.total ?? 0,
    messages: messages[0]?.total ?? 0,
  };
}
