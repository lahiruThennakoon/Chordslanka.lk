import Link from "next/link";
import { auth } from "@/auth";
import { getDb } from "@/db";
import { getLegacyExtractionQueueCounts } from "@/server/services/legacy-extraction";
import { redirect } from "next/navigation";
import { LegacyImportForm } from "./_components/legacy-import-form";

export const instant = false;

export default async function AdminLegacyPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/admin/signin");
  }

  const extraction = await getLegacyExtractionQueueCounts(getDb());

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Legacy import</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Register JPG/PDF chord sheets for extraction, one at a time or as a
          batch. Items enter the queue as <strong>Legacy</strong> — never
          auto-published.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-5">
        <div className="rounded-md border border-zinc-200 bg-white p-3 text-sm">
          <p className="text-xs text-zinc-500">Queued</p>
          <p className="text-2xl font-semibold tabular-nums">{extraction.queued}</p>
        </div>
        <div className="rounded-md border border-zinc-200 bg-white p-3 text-sm">
          <p className="text-xs text-zinc-500">Processing</p>
          <p className="text-2xl font-semibold tabular-nums">
            {extraction.processing}
          </p>
        </div>
        <div className="rounded-md border border-zinc-200 bg-white p-3 text-sm">
          <p className="text-xs text-zinc-500" title="Worker stopped mid-job">
            Stalled
          </p>
          <p className="text-2xl font-semibold tabular-nums text-amber-700">
            {extraction.stalled}
          </p>
        </div>
        <div className="rounded-md border border-zinc-200 bg-white p-3 text-sm">
          <p className="text-xs text-zinc-500">Failed</p>
          <p className="text-2xl font-semibold tabular-nums text-red-700">
            {extraction.failed}
          </p>
        </div>
        <div className="rounded-md border border-zinc-200 bg-white p-3 text-sm">
          <p className="text-xs text-zinc-500">Done today / cap</p>
          <p className="text-2xl font-semibold tabular-nums">
            {extraction.processedToday}
            <span className="text-base font-normal text-zinc-400">
              {" "}
              / {extraction.dailyCap}
            </span>
          </p>
        </div>
      </div>

      <LegacyImportForm />

      <p className="text-xs text-zinc-500">
        Worker runs on Vercel Cron (<code>/api/cron/legacy-extract</code>) every
        30 minutes, 5 jobs a batch, or <code>npm run legacy:extract</code>{" "}
        locally. Sinhala sheets are read with Tesseract; PDF pages keep their
        chord columns from the embedded text layer.
      </p>

      <Link href="/admin/queue" className="text-sm text-zinc-600 underline">
        ← Back to review queue
      </Link>
    </div>
  );
}