import Link from "next/link";
import { auth } from "@/auth";
import { getDb } from "@/db";
import { getAdminDashboardStats } from "@/server/queries/admin-dashboard-stats";
import { redirect } from "next/navigation";

export const instant = false;

export default async function AdminHomePage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/admin/signin");
  }

  const stats = await getAdminDashboardStats(getDb());

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Catalog and submission overview.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Pending submissions"
          value={stats.pendingSubmissions}
          href="/admin/queue"
          emphasis
        />
        <StatCard label="Total songs" value={stats.totalSongs} href="/admin/songs" />
        <StatCard
          label="Published"
          value={stats.publishedSongs}
          href="/admin/songs"
        />
        <StatCard label="Draft" value={stats.draftSongs} href="/admin/songs" />
        <StatCard label="Hidden" value={stats.hiddenSongs} href="/admin/songs" />
        <StatCard label="Removed" value={stats.removedSongs} href="/admin/songs" />
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/admin/queue"
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
        >
          Open review queue
        </Link>
        <Link
          href="/admin/songs"
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-white"
        >
          Browse songs
        </Link>
        <Link
          href="/upload"
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm text-zinc-600 hover:bg-white"
          target="_blank"
          rel="noreferrer"
        >
          Public upload page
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