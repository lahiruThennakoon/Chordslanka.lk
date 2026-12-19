/** What visitors may send through the request and report forms, checked and trimmed. */

const MAX_SHORT = 200;
const MAX_LONG = 2000;

export type InboxError = "missing_title" | "missing_message" | "too_long" | "bad_email";

const clean = (value: unknown): string =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";

/** Keep line breaks in longer text, but not runs of blank lines. */
const cleanLong = (value: unknown): string =>
  typeof value === "string"
    ? value.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim()
    : "";

const orNull = (value: string): string | null => (value === "" ? null : value);

export type SongRequestInput = {
  title: string;
  artistName: string | null;
  note: string | null;
  requesterName: string | null;
};

export function parseSongRequest(
  raw: Record<string, unknown>,
): { ok: true; value: SongRequestInput } | { ok: false; error: InboxError } {
  const title = clean(raw.title);
  const artistName = clean(raw.artistName);
  const note = cleanLong(raw.note);
  const requesterName = clean(raw.requesterName);
  if (title === "") return { ok: false, error: "missing_title" };
  if (
    title.length > MAX_SHORT ||
    artistName.length > MAX_SHORT ||
    requesterName.length > MAX_SHORT ||
    note.length > MAX_LONG
  ) {
    return { ok: false, error: "too_long" };
  }
  return {
    ok: true,
    value: {
      title,
      artistName: orNull(artistName),
      note: orNull(note),
      requesterName: orNull(requesterName),
    },
  };
}

export type SongFeedbackInput = { message: string; reporterName: string | null };

export function parseSongFeedback(
  raw: Record<string, unknown>,
): { ok: true; value: SongFeedbackInput } | { ok: false; error: InboxError } {
  const message = cleanLong(raw.message);
  const reporterName = clean(raw.reporterName);
  if (message === "") return { ok: false, error: "missing_message" };
  if (message.length > MAX_LONG || reporterName.length > MAX_SHORT) {
    return { ok: false, error: "too_long" };
  }
  return { ok: true, value: { message, reporterName: orNull(reporterName) } };
}

export type SiteMessageTopic = "general" | "rights" | "advertising" | "privacy";
const TOPICS: readonly SiteMessageTopic[] = ["general", "rights", "advertising", "privacy"];

export type SiteMessageInput = {
  topic: SiteMessageTopic;
  message: string;
  senderName: string | null;
  senderEmail: string | null;
};

export function parseSiteMessage(
  raw: Record<string, unknown>,
): { ok: true; value: SiteMessageInput } | { ok: false; error: InboxError } {
  const message = cleanLong(raw.message);
  const senderName = clean(raw.senderName);
  const senderEmail = clean(raw.senderEmail).toLowerCase();
  const topic = TOPICS.find((known) => known === raw.topic) ?? "general";
  if (message === "") return { ok: false, error: "missing_message" };
  if (message.length > MAX_LONG || senderName.length > MAX_SHORT || senderEmail.length > MAX_SHORT) {
    return { ok: false, error: "too_long" };
  }
  if (senderEmail !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail)) {
    return { ok: false, error: "bad_email" };
  }
  return { ok: true, value: { topic, message, senderName: orNull(senderName), senderEmail: orNull(senderEmail) } };
}

export function inboxErrorText(error: InboxError): string {
  switch (error) {
    case "missing_title":
      return "Enter the song title.";
    case "missing_message":
      return "Say what is wrong, and where in the song.";
    case "bad_email":
      return "That email address does not look right. Check it, or leave it empty.";
    case "too_long":
      return "That is too long. Shorten it and send again.";
  }
}
