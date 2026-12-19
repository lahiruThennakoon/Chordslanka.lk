import Link from "next/link";
import { auth } from "@/auth";
import { getDb } from "@/db";
import { getAdminDashboardStats } from "@/server/queries/admin-dashboard-stats";
import { countOpenInbox } from "@/server/queries/inbox";
import { redirect } from "next/navigation";

export const instant = false;

export default async function AdminHomePage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/admin/signin");
  }

  const [stats, inbox] = await Promise.all([
    getAdminDashboardStats(getDb()),
    countOpenInbox(getDb()),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Catalog, queue, and legacy AI pipeline overview.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Queue
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard
            label="Pending total"
            value={stats.pendingSubmissions}
            href="/admin/queue"
            emphasis={stats.pendingSubmissions > 0}
          />
          <StatCard
            label="Pending public"
            value={stats.pendingPublic}
            href="/admin/queue"
          />
          <StatCard
            label="Pending legacy"
            value={stats.pendingLegacy}
            href="/admin/queue"
          />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Inbox
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard
            label="Reported problems"
            value={inbox.feedback}
            href="/admin/inbox"
            emphasis={inbox.feedback > 0}
          />
          <StatCard label="Song requests" value={inbox.requests} href="/admin/inbox" />
          <StatCard
            label="Messages"
            value={inbox.messages}
            href="/admin/inbox"
            emphasis={inbox.messages > 0}
          />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Catalog
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard label="Total songs" value={stats.totalSongs} href="/admin/songs" />
          <StatCard label="Published" value={stats.publishedSongs} href="/admin/songs" />
          <StatCard label="From public upload" value={stats.songsPublicSource} href="/admin/songs" />
          <StatCard label="From legacy import" value={stats.songsLegacySource} href="/admin/songs" />
          <StatCard label="Draft" value={stats.draftSongs} href="/admin/songs" />
          <StatCard label="Hidden / removed" value={stats.hiddenSongs + stats.removedSongs} href="/admin/songs" />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Legacy extraction (M4)
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Queued jobs"
            value={stats.legacyExtractionQueued}
            href="/admin/legacy"
          />
          <StatCard
            label="Failed jobs"
            value={stats.legacyExtractionFailed}
            href="/admin/legacy"
            emphasis={stats.legacyExtractionFailed > 0}
          />
          <div className="rounded-md border border-zinc-200 bg-white p-4 sm:col-span-2">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              Processed today / cap
            </p>
            <p className="mt-2 text-3xl font-semibold tabular-nums">
              {stats.legacyProcessedToday}{" "}
              <span className="text-lg font-normal text-zinc-400">
                / {stats.legacyDailyCap}
              </span>
            </p>
          </div>
        </div>
      </section>

      {stats.topArtists.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
            Top published artists
          </h2>
          <ul className="divide-y divide-zinc-100 rounded-md border border-zinc-200 bg-white">
            {stats.topArtists.map((a) => (
              <li
                key={a.name}
                className="flex items-center justify-between px-4 py-2 text-sm"
              >
                <span className="font-medium">{a.name}</span>
                <span className="tabular-nums text-zinc-500">
                  {a.publishedCount} song{a.publishedCount === 1 ? "" : "s"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Link
          href="/admin/queue"
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
        >
          Open review queue
        </Link>
        <Link
          href="/admin/legacy"
          className="rounded-md border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-950 hover:bg-amber-100"
        >
          Legacy import
        </Link>
        <Link
          href="/admin/songs"
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-white"
        >
          Browse songs
        </Link>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  href,
  emphasis,
}: {
  label: string;
  value: number;
  href: string;
  emphasis?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`rounded-md border bg-white p-4 transition hover:border-zinc-400 ${
        emphasis ? "border-amber-200 ring-1 ring-amber-100" : "border-zinc-200"
      }`}
    >
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
        {label}
      </p>
      <p className="mt-2 text-3xl font-semibold tabular-nums">{value}</p>
    </Link>
  );
}