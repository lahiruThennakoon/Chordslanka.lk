"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { getDb } from "@/db";
import { siteMessages, songFeedback, songRequests } from "@/db/schema";
import { logAdminAction } from "@/lib/audit/log";

type Closed = "done" | "dismissed";

async function adminEmail(): Promise<string | null> {
  const session = await auth();
  return session?.user?.email ?? null;
}

const isId = (value: string) => /^[0-9a-f-]{36}$/i.test(value);

export async function closeSongRequestAction(id: string, status: Closed): Promise<void> {
  const by = await adminEmail();
  if (!by || !isId(id)) return;
  await getDb().update(songRequests).set({ status }).where(eq(songRequests.id, id));
  logAdminAction("close_song_request", { requestId: id, status, by });
  revalidatePath("/admin/inbox");
}

export async function closeSiteMessageAction(id: string, status: Closed): Promise<void> {
  const by = await adminEmail();
  if (!by || !isId(id)) return;
  await getDb().update(siteMessages).set({ status }).where(eq(siteMessages.id, id));
  logAdminAction("close_site_message", { messageId: id, status, by });
  revalidatePath("/admin/inbox");
}

export async function closeSongFeedbackAction(id: string, status: Closed): Promise<void> {
  const by = await adminEmail();
  if (!by || !isId(id)) return;
  await getDb().update(songFeedback).set({ status }).where(eq(songFeedback.id, id));
  logAdminAction("close_song_feedback", { feedbackId: id, status, by });
  revalidatePath("/admin/inbox");
}
