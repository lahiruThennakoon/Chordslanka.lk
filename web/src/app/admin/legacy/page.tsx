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
          Register JPG/PDF chord sheets for AI extraction. Items enter the queue
          as <strong>Legacy</strong> — never auto-published.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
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
        Worker runs on Vercel Cron (<code>/api/cron/legacy-extract</code>) or{" "}
        <code>npm run legacy:extract</code> locally. With{" "}
        <code>OPENAI_API_KEY</code>, JPG/PNG/PDF sheets are transcribed (PDF
        pages rasterized first); otherwise stub text is stored (see job{" "}
        <code>last_error</code> note).
      </p>

      <Link href="/admin/queue" className="text-sm text-zinc-600 underline">
        ← Back to review queue
      </Link>
    </div>
  );
}