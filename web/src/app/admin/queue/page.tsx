import { auth } from "@/auth";
import { getDb } from "@/db";
import { listPendingSubmissions } from "@/server/queries/pending-submissions";
import { redirect } from "next/navigation";
import { QueueRow } from "./_components/queue-row";

export default async function AdminQueuePage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/admin/signin");
  }

  const pending = await listPendingSubmissions(getDb());

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Review queue</h1>
        <p className="text-sm text-zinc-600">
          {pending.length} pending submission{pending.length === 1 ? "" : "s"}
        </p>
      </div>

      {pending.length === 0 ? (
        <div className="rounded-md border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
          No pending submissions. Run{" "}
          <code className="text-xs">npm run seed:pending</code> in{" "}
          <code className="text-xs">web/</code> to add a test row (dev).
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border border-zinc-200 bg-white">
          <table className="min-w-full text-left">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-3 py-2">Source</th>
                <th className="px-3 py-2">Title</th>
                <th className="px-3 py-2">Artist</th>
                <th className="px-3 py-2">Contributor</th>
                <th className="px-3 py-2">Submitted</th>
                <th className="px-3 py-2">Extraction</th>
                <th className="px-3 py-2">File</th>
                <th className="px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pending.map((row) => (
                <QueueRow key={row.id} row={row} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}