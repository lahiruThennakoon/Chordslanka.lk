"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  LEGACY_CONTRIBUTOR_NAME,
  parseLegacyFilename,
} from "@/lib/legacy-import";
import { MAX_UPLOAD_BYTES } from "@/server/upload/schema";

type RowStatus = "pending" | "uploading" | "done" | "error";

type Row = {
  file: File;
  title: string;
  artist: string;
  status: RowStatus;
  error?: string;
};

function toRow(file: File): Row {
  const parsed = parseLegacyFilename(file.name);
  const tooLarge = file.size > MAX_UPLOAD_BYTES;
  return {
    file,
    title: parsed.title,
    artist: parsed.artist,
    status: tooLarge ? "error" : "pending",
    error: tooLarge ? "Over 1 MB" : undefined,
  };
}

export function LegacyImportForm() {
  const router = useRouter();
  const [contributorName, setContributorName] = useState(
    LEGACY_CONTRIBUTOR_NAME,
  );
  const [rows, setRows] = useState<Row[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pending = rows.filter((r) => r.status === "pending").length;

  function addFiles(files: FileList | null) {
    if (!files?.length) return;
    // Read the live FileList now: the input is cleared before React runs the
    // updater, and clearing it empties the list.
    const added = Array.from(files).map(toRow);
    setError(null);
    setRows((prev) => [...prev, ...added]);
  }

  function updateRow(index: number, patch: Partial<Row>) {
    setRows((prev) =>
      prev.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    );
  }

  async function uploadRow(row: Row): Promise<Partial<Row>> {
    const form = new FormData();
    form.set("title", row.title.trim());
    form.set("artist", row.artist.trim());
    form.set("contributorName", contributorName.trim());
    form.set("file", row.file);

    try {
      const res = await fetch("/api/admin/legacy/upload", {
        method: "POST",
        body: form,
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        return { status: "error", error: data.error ?? "Upload failed" };
      }
      return { status: "done", error: undefined };
    } catch {
      return { status: "error", error: "Upload failed" };
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!contributorName.trim()) {
      setError("Contributor name is required.");
      return;
    }
    if (pending === 0) {
      setError(
        rows.length === 0
          ? "Choose at least one file (JPG or PDF, max 1 MB each)."
          : "Nothing left to import — remove the flagged rows or add more files.",
      );
      return;
    }

    setUploading(true);
    setError(null);

    // One request per file keeps each body small and lets a single bad scan
    // fail without taking the rest of the batch with it.
    for (let i = 0; i < rows.length; i++) {
      if (rows[i]!.status !== "pending") continue;
      updateRow(i, { status: "uploading" });
      const result = await uploadRow(rows[i]!);
      updateRow(i, result);
    }

    setUploading(false);
    router.refresh();
  }

  return (
    <form
      onSubmit={(e) => void onSubmit(e)}
      className="space-y-4 rounded-md border border-zinc-200 bg-white p-6"
    >
      <label className="block max-w-md text-sm font-medium">
        Contributor name
        <input
          required
          value={contributorName}
          onChange={(e) => setContributorName(e.target.value)}
          className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
        />
        <span className="mt-1 block text-xs font-normal text-zinc-500">
          Credited on every song in this batch.
        </span>
      </label>

      <label className="block max-w-md text-sm font-medium">
        Files (JPG or PDF, ≤ 1 MB each)
        <input
          type="file"
          multiple
          accept="image/*,application/pdf"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
          className="mt-1 block w-full text-sm"
        />
        <span className="mt-1 block text-xs font-normal text-zinc-500">
          Name files <code>Artist - Title.pdf</code> to fill both fields.
        </span>
      </label>

      {rows.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-zinc-500">
                <th className="py-2 pr-3 font-medium">File</th>
                <th className="py-2 pr-3 font-medium">Title</th>
                <th className="py-2 pr-3 font-medium">Artist</th>
                <th className="py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {rows.map((row, index) => (
                <tr key={`${row.file.name}-${index}`}>
                  <td className="max-w-[12rem] truncate py-2 pr-3 text-zinc-600">
                    {row.file.name}
                  </td>
                  <td className="py-2 pr-3">
                    <input
                      value={row.title}
                      onChange={(e) => updateRow(index, { title: e.target.value })}
                      placeholder="From filename"
                      disabled={row.status === "done"}
                      className="w-40 rounded-md border border-zinc-300 px-2 py-1 text-sm disabled:bg-zinc-50"
                    />
                  </td>
                  <td className="py-2 pr-3">
                    <input
                      value={row.artist}
                      onChange={(e) => updateRow(index, { artist: e.target.value })}
                      placeholder="Blank"
                      disabled={row.status === "done"}
                      className="w-40 rounded-md border border-zinc-300 px-2 py-1 text-sm disabled:bg-zinc-50"
                    />
                  </td>
                  <td className="py-2 text-xs">
                    <div className="flex items-center gap-3">
                      {row.status === "done" ? (
                        <span className="text-emerald-700">Queued</span>
                      ) : row.status === "uploading" ? (
                        <span className="text-zinc-500">Uploading…</span>
                      ) : row.status === "error" ? (
                        <span className="text-red-600">{row.error}</span>
                      ) : (
                        <span className="text-zinc-500">Ready</span>
                      )}
                      {row.status === "uploading" ? null : (
                        <button
                          type="button"
                          onClick={() =>
                            setRows((prev) => prev.filter((_, i) => i !== index))
                          }
                          className="text-zinc-500 hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={uploading}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
        >
          {uploading
            ? "Uploading…"
            : `Import ${pending || ""} file${pending === 1 ? "" : "s"}`.trim()}
        </button>
        {rows.some((r) => r.status === "done") ? (
          <button
            type="button"
            onClick={() => setRows([])}
            className="text-sm text-zinc-600 hover:underline"
          >
            Clear list
          </button>
        ) : null}
      </div>
    </form>
  );
}
