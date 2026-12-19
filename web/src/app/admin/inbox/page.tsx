import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getDb } from "@/db";
import { listOpenSiteMessages, listOpenSongFeedback, listOpenSongRequests } from "@/server/queries/inbox";
import { closeSiteMessageAction, closeSongFeedbackAction, closeSongRequestAction } from "./actions";

const TOPIC_NAMES = {
  general: "Question or comment",
  rights: "Copyright",
  advertising: "Advertising",
  privacy: "Account or personal data",
} as const;

export const instant = false;

const when = (date: Date) =>
  date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function CloseButtons({ close }: { close: (status: "done" | "dismissed") => Promise<void> }) {
  return (
    <div className="flex shrink-0 gap-2">
      <form action={close.bind(null, "done")}>
        <button
          type="submit"
          className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-800"
        >
          Done
        </button>
      </form>
      <form action={close.bind(null, "dismissed")}>
        <button
          type="submit"
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100"
        >
          Dismiss
        </button>
      </form>
    </div>
  );
}

export default async function AdminInboxPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/admin/signin");
  }

  const db = getDb();
  const [requests, feedback, messages] = await Promise.all([
    listOpenSongRequests(db),
    listOpenSongFeedback(db),
    listOpenSiteMessages(db),
  ]);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold">Inbox</h1>
        <p className="mt-1 text-sm text-zinc-600">
          What visitors asked for and what they say is wrong.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Messages ({messages.length})
        </h2>
        {messages.length === 0 ? (
          <p className="rounded-md border border-dashed border-zinc-300 bg-white px-4 py-6 text-sm text-zinc-500">
            No open messages.
          </p>
        ) : (
          <ul className="divide-y divide-zinc-100 rounded-md border border-zinc-200 bg-white">
            {messages.map((item) => (
              <li key={item.id} className="flex flex-wrap items-start justify-between gap-4 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{TOPIC_NAMES[item.topic] ?? item.topic}</p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-zinc-800">{item.message}</p>
                  <p className="mt-1 break-words text-xs text-zinc-500">
                    {item.senderName ?? "Anonymous"}
                    {item.senderEmail ? (
                      <>
                        {" · "}
                        <a href={`mailto:${item.senderEmail}`} className="underline">
                          {item.senderEmail}
                        </a>
                      </>
                    ) : null}
                    {" · "}
                    {when(item.createdAt)}
                  </p>
                </div>
                <CloseButtons close={closeSiteMessageAction.bind(null, item.id)} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Reported problems ({feedback.length})
        </h2>
        {feedback.length === 0 ? (
          <p className="rounded-md border border-dashed border-zinc-300 bg-white px-4 py-6 text-sm text-zinc-500">
            No open reports.
          </p>
        ) : (
          <ul className="divide-y divide-zinc-100 rounded-md border border-zinc-200 bg-white">
            {feedback.map((item) => (
              <li key={item.id} className="flex flex-wrap items-start justify-between gap-4 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {item.songTitle}{" "}
                    <Link href={`/admin/songs/${item.songId}`} className="text-sm font-normal text-rose-700 underline">
                      Edit
                    </Link>{" "}
                    <Link href={`/songs/${item.songId}`} className="text-sm font-normal text-zinc-600 underline">
                      View
                    </Link>
                  </p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-zinc-800">{item.message}</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {item.reporterName ?? "Anonymous"} · {when(item.createdAt)}
                  </p>
                </div>
                <CloseButtons close={closeSongFeedbackAction.bind(null, item.id)} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Song requests ({requests.length})
        </h2>
        {requests.length === 0 ? (
          <p className="rounded-md border border-dashed border-zinc-300 bg-white px-4 py-6 text-sm text-zinc-500">
            No open requests.
          </p>
        ) : (
          <ul className="divide-y divide-zinc-100 rounded-md border border-zinc-200 bg-white">
            {requests.map((item) => (
              <li key={item.id} className="flex flex-wrap items-start justify-between gap-4 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {item.title}
                    {item.artistName ? (
                      <span className="font-normal text-zinc-600"> — {item.artistName}</span>
                    ) : null}
                  </p>
                  {item.note ? (
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-zinc-800">{item.note}</p>
                  ) : null}
                  <p className="mt-1 text-xs text-zinc-500">
                    {item.requesterName ?? "Anonymous"} · {when(item.createdAt)}
                  </p>
                </div>
                <CloseButtons close={closeSongRequestAction.bind(null, item.id)} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
