import type { PendingSubmissionRow } from "@/server/queries/pending-submissions";
import { ApproveButton } from "./approve-button";
import { RejectButton } from "./reject-button";

function formatDate(d: Date) {
  return new Intl.DateTimeFormat("en-LK", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

export function QueueRow({ row }: { row: PendingSubmissionRow }) {
  const badge =
    row.sourceBadge === "legacy"
      ? { label: "Legacy", className: "bg-amber-100 text-amber-900" }
      : { label: "Public", className: "bg-sky-100 text-sky-900" };

  return (
    <tr className="border-b border-zinc-100 align-top">
      <td className="px-3 py-3">
        <span
          className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${badge.className}`}
        >
          {badge.label}
        </span>
      </td>
      <td className="px-3 py-3 text-sm font-medium">{row.title}</td>
      <td className="px-3 py-3 text-sm text-zinc-700">{row.artistName}</td>
      <td className="px-3 py-3 text-sm text-zinc-700">{row.contributorName}</td>
      <td className="px-3 py-3 text-sm text-zinc-500">{formatDate(row.createdAt)}</td>
      <td className="px-3 py-3 text-xs text-zinc-600">
        {row.sourceBadge === "legacy" ? (
          row.extractionStatus ? (
            <span
              title={row.extractionError ?? undefined}
              className={
                row.extractionStatus === "failed"
                  ? "text-red-700"
                  : row.extractionStatus === "succeeded"
                    ? "text-emerald-700"
                    : "text-amber-800"
              }
            >
              {row.extractionStatus}
            </span>
          ) : (
            <span className="text-zinc-400">no job</span>
          )
        ) : (
          <span className="text-zinc-400">—</span>
        )}
      </td>
      <td className="px-3 py-3 text-sm">
        {row.hasFile ? (
          <span className="flex flex-col gap-0.5">
            <a
              href={`/api/admin/submissions/${row.id}/file`}
              className="text-zinc-900 underline hover:text-zinc-600"
            >
              {row.originalFilename ?? "View file"}
            </a>
            <a
              href={`/api/admin/submissions/${row.id}/file?download=1`}
              className="text-xs text-zinc-500 underline hover:text-zinc-700"
            >
              Download
            </a>
          </span>
        ) : (
          <span className="text-zinc-400">—</span>
        )}
      </td>
      <td className="px-3 py-3">
        <div className="flex flex-wrap gap-2">
          <ApproveButton
            submissionId={row.id}
            title={row.title}
            sourceBadge={row.sourceBadge}
            extractionStatus={row.extractionStatus}
          />
          <RejectButton submissionId={row.id} title={row.title} />
        </div>
      </td>
    </tr>
  );
}