"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  approveSubmissionAction,
  getDuplicateWarning,
} from "../actions";

export function ApproveButton({
  submissionId,
  title,
  sourceBadge,
  extractionStatus,
}: {
  submissionId: string;
  title: string;
  sourceBadge: "legacy" | "public";
  extractionStatus: string | null;
}) {
  const legacyBlocked =
    sourceBadge === "legacy" &&
    extractionStatus !== null &&
    extractionStatus !== "succeeded";
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [duplicateTitle, setDuplicateTitle] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runApprove(ackDuplicate: boolean) {
    setLoading(true);
    setError(null);
    const result = await approveSubmissionAction(submissionId, ackDuplicate);
    setLoading(false);

    if (result.ok) {
      setOpen(false);
      router.push(`/admin/songs/${result.songId}`);
      return;
    }

    if (result.error === "duplicate_warning") {
      setDuplicateTitle(result.existingTitle);
      setOpen(true);
      return;
    }

    setError(
      result.error === "not_found"
        ? "Submission not found."
        : "Could not approve.",
    );
  }

  async function onApproveClick() {
    if (legacyBlocked) {
      setError(
        extractionStatus === "failed"
          ? "Extraction failed. Re-upload or fix the job before approving."
          : "Wait for AI extraction to succeed (or run npm run legacy:extract locally).",
      );
      return;
    }
    const warn = await getDuplicateWarning(submissionId);
    if (!warn.ok) {
      setError("Could not check duplicates.");
      return;
    }
    if (warn.duplicate) {
      setDuplicateTitle(warn.duplicate.existingTitle);
      setOpen(true);
      return;
    }
    await runApprove(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void onApproveClick()}
        disabled={loading || legacyBlocked}
        title={
          legacyBlocked
            ? "Legacy import: approve after extraction shows succeeded"
            : undefined
        }
        className="rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
      >
        Approve
      </button>
      {error ? (
        <p className="w-full text-xs text-red-600">{error}</p>
      ) : null}
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-w-md rounded-lg bg-white p-6 shadow-lg">
            <h2 className="text-lg font-semibold">Possible duplicate</h2>
            <p className="mt-2 text-sm text-zinc-600">
              A published song already matches title + artist for{" "}
              <strong>{title}</strong>
              {duplicateTitle ? (
                <>
                  {" "}
                  (existing: <strong>{duplicateTitle}</strong>)
                </>
              ) : null}
              . Approve anyway?
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm"
                onClick={() => setOpen(false)}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rounded-md bg-emerald-700 px-3 py-1.5 text-sm text-white"
                onClick={() => void runApprove(true)}
                disabled={loading}
              >
                Approve anyway
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}