"use client";

import { useActionState } from "react";
import {
  contactAction,
  reportSongAction,
  requestSongAction,
  type InboxFormState,
} from "@/app/(site)/inbox-actions";

const IDLE: InboxFormState = { status: "idle" };

const inputClass =
  "mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 outline-none focus:border-rose-600 focus:ring-4 focus:ring-rose-100";
const labelClass = "block text-sm font-medium text-zinc-800";
const submitClass =
  "rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-onaccent hover:bg-accent-strong disabled:opacity-60";

/** Hidden from people and screen readers; only a bot fills it in. */
function Trap() {
  return (
    <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
      <label>
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

function ErrorLine({ state }: { state: InboxFormState }) {
  return (
    <p role="alert" className="text-sm font-medium text-rose-700">
      {state.status === "error" ? state.message : null}
    </p>
  );
}

function Sent({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
      {children}
    </p>
  );
}

export function RequestSongForm({ title, artistName }: { title?: string; artistName?: string }) {
  const [state, action, pending] = useActionState(requestSongAction, IDLE);

  if (state.status === "sent") {
    return <Sent>Request sent. Thank you — it is on the list.</Sent>;
  }

  return (
    <form action={action} className="relative space-y-4">
      <Trap />
      <div>
        <label htmlFor="request-title" className={labelClass}>
          Song title
        </label>
        <input id="request-title" name="title" required maxLength={200} defaultValue={title} className={inputClass} />
      </div>
      <div>
        <label htmlFor="request-artist" className={labelClass}>
          Artist <span className="font-normal text-zinc-500">(optional)</span>
        </label>
        <input id="request-artist" name="artistName" maxLength={200} defaultValue={artistName} className={inputClass} />
      </div>
      <div>
        <label htmlFor="request-note" className={labelClass}>
          Anything that helps find it <span className="font-normal text-zinc-500">(optional)</span>
        </label>
        <textarea
          id="request-note"
          name="note"
          rows={3}
          maxLength={2000}
          placeholder="A line of the lyrics, the film it is from, a link to a recording"
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="request-name" className={labelClass}>
          Your name <span className="font-normal text-zinc-500">(optional)</span>
        </label>
        <input id="request-name" name="requesterName" maxLength={200} autoComplete="name" className={inputClass} />
      </div>
      <ErrorLine state={state} />
      <button type="submit" disabled={pending} className={submitClass}>
        {pending ? "Sending…" : "Send request"}
      </button>
    </form>
  );
}

const TOPIC_LABELS = [
  ["general", "A question or a comment"],
  ["rights", "Copyright: ask for a song to be removed or corrected"],
  ["advertising", "Advertising or sponsorship"],
  ["privacy", "My account or my personal data"],
] as const;

export function ContactForm({ topic }: { topic?: string }) {
  const [state, action, pending] = useActionState(contactAction, IDLE);

  if (state.status === "sent") {
    return <Sent>Message sent. Thank you — if you left an email address, we will reply to it.</Sent>;
  }

  return (
    <form action={action} className="relative space-y-4">
      <Trap />
      <div>
        <label htmlFor="contact-topic" className={labelClass}>
          What is it about?
        </label>
        <select
          id="contact-topic"
          name="topic"
          defaultValue={TOPIC_LABELS.some(([value]) => value === topic) ? topic : "general"}
          className={inputClass}
        >
          {TOPIC_LABELS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="contact-message" className={labelClass}>
          Your message
        </label>
        <textarea id="contact-message" name="message" required rows={6} maxLength={2000} className={inputClass} />
      </div>
      <div>
        <label htmlFor="contact-name" className={labelClass}>
          Your name <span className="font-normal text-zinc-500">(optional)</span>
        </label>
        <input id="contact-name" name="senderName" maxLength={200} autoComplete="name" className={inputClass} />
      </div>
      <div>
        <label htmlFor="contact-email" className={labelClass}>
          Your email <span className="font-normal text-zinc-500">(needed if you want a reply)</span>
        </label>
        <input
          id="contact-email"
          name="senderEmail"
          type="email"
          maxLength={200}
          autoComplete="email"
          className={inputClass}
        />
      </div>
      <ErrorLine state={state} />
      <button type="submit" disabled={pending} className={submitClass}>
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}

export function ReportSongForm({ songId }: { songId: string }) {
  const [state, action, pending] = useActionState(reportSongAction.bind(null, songId), IDLE);

  if (state.status === "sent") {
    return <Sent>Report sent. Thank you — an editor will check the sheet.</Sent>;
  }

  return (
    <form action={action} className="relative space-y-3">
      <Trap />
      <div>
        <label htmlFor="report-message" className={labelClass}>
          What is wrong, and where?
        </label>
        <textarea
          id="report-message"
          name="message"
          required
          rows={3}
          maxLength={2000}
          placeholder="Second verse, line 2: the chord over “sihina” should be Am, not A"
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="report-name" className={labelClass}>
          Your name <span className="font-normal text-zinc-500">(optional)</span>
        </label>
        <input id="report-name" name="reporterName" maxLength={200} autoComplete="name" className={inputClass} />
      </div>
      <ErrorLine state={state} />
      <button type="submit" disabled={pending} className={submitClass}>
        {pending ? "Sending…" : "Send report"}
      </button>
    </form>
  );
}
