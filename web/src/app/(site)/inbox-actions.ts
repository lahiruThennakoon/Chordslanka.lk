"use server";

import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/db";
import { siteMessages, songFeedback, songRequests, songs } from "@/db/schema";
import { inboxErrorText, parseSiteMessage, parseSongFeedback, parseSongRequest } from "@/lib/inbox-input";
import { clientIpFrom } from "@/lib/http/client-ip";
import { checkUploadRateLimit } from "@/lib/rate-limit/upload";

export type InboxFormState =
  | { status: "idle" }
  | { status: "sent" }
  | { status: "error"; message: string };

const SENT: InboxFormState = { status: "sent" };
const TOO_MANY: InboxFormState = {
  status: "error",
  message: "You have sent several of these already. Try again in an hour.",
};
const FAILED: InboxFormState = {
  status: "error",
  message: "That did not send. Try again in a moment.",
};

/**
 * Bots fill every field; people never see this one. A filled trap is answered
 * as if it worked, so the bot learns nothing.
 */
const trapped = (form: FormData) => String(form.get("website") ?? "") !== "";

/** Messages share one allowance per address, kept apart from song uploads. */
async function allowed(): Promise<boolean> {
  const ip = clientIpFrom(await headers());
  const result = await checkUploadRateLimit(getDb(), `inbox:${ip}`);
  return result.ok;
}

export async function requestSongAction(
  _previous: InboxFormState,
  form: FormData,
): Promise<InboxFormState> {
  if (trapped(form)) return SENT;
  const parsed = parseSongRequest(Object.fromEntries(form));
  if (!parsed.ok) return { status: "error", message: inboxErrorText(parsed.error) };

  try {
    if (!(await allowed())) return TOO_MANY;
    await getDb().insert(songRequests).values(parsed.value);
    return SENT;
  } catch (error) {
    console.error("[request] could not save song request:", error);
    return FAILED;
  }
}

export async function contactAction(
  _previous: InboxFormState,
  form: FormData,
): Promise<InboxFormState> {
  if (trapped(form)) return SENT;
  const parsed = parseSiteMessage(Object.fromEntries(form));
  if (!parsed.ok) return { status: "error", message: inboxErrorText(parsed.error) };

  try {
    if (!(await allowed())) return TOO_MANY;
    await getDb().insert(siteMessages).values(parsed.value);
    return SENT;
  } catch (error) {
    console.error("[contact] could not save message:", error);
    return FAILED;
  }
}

export async function reportSongAction(
  songId: string,
  _previous: InboxFormState,
  form: FormData,
): Promise<InboxFormState> {
  if (trapped(form)) return SENT;
  const parsed = parseSongFeedback(Object.fromEntries(form));
  if (!parsed.ok) return { status: "error", message: inboxErrorText(parsed.error) };
  if (!/^[0-9a-f-]{36}$/i.test(songId)) return FAILED;

  try {
    const db = getDb();
    const found = await db
      .select({ id: songs.id })
      .from(songs)
      .where(and(eq(songs.id, songId), eq(songs.status, "published")))
      .limit(1);
    if (!found[0]) return FAILED;
    if (!(await allowed())) return TOO_MANY;
    await db.insert(songFeedback).values({ songId, ...parsed.value });
    return SENT;
  } catch (error) {
    console.error("[report] could not save song feedback:", error);
    return FAILED;
  }
}
