"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { rejectSubmissionAction } from "../actions";

export function RejectButton({
  submissionId,
  title,
}: {
  submissionId: string;
  title: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onConfirm() {
    setLoading(true);
    setError(null);
    const result = await rejectSubmissionAction(submissionId);
    setLoading(false);
    if (result.ok) {
      setOpen(false);
      router.refresh();
      return;
    }
    setError(
      result.error === "not_found" ? "Submission not found." : "Could not reject.",
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={loading}
        className="rounded-md border border-red-300 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
      >
        Reject
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-w-md rounded-lg bg-white p-6 shadow-lg">
            <h2 className="text-lg font-semibold">Reject submission?</h2>
            <p className="mt-2 text-sm text-zinc-600">
              This deletes <strong>{title}</strong> and its uploaded file.
              This cannot be undone.
            </p>
            {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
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
                className="rounded-md bg-red-700 px-3 py-1.5 text-sm text-white"
                onClick={() => void onConfirm()}
                disabled={loading}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}