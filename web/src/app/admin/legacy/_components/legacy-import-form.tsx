"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function LegacyImportForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Choose a file (JPG, PDF, etc., max 1 MB).");
      return;
    }
    setLoading(true);
    setError(null);
    setMessage(null);
    const form = new FormData();
    form.set("title", title.trim());
    form.set("artist", artist.trim());
    form.set("file", file);

    try {
      const res = await fetch("/api/admin/legacy/upload", {
        method: "POST",
        body: form,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        submissionId?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Upload failed");
        return;
      }
      setMessage("Legacy submission queued for extraction.");
      setTitle("");
      setArtist("");
      setFile(null);
      router.refresh();
    } catch {
      setError("Upload failed. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void onSubmit(e)}
      className="max-w-md space-y-4 rounded-md border border-zinc-200 bg-white p-6"
    >
      <label className="block text-sm font-medium">
        Title
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
        />
      </label>
      <label className="block text-sm font-medium">
        Artist
        <input
          required
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
          className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
        />
      </label>
      <label className="block text-sm font-medium">
        File (≤ 1 MB)
        <input
          type="file"
          required
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="mt-1 block w-full text-sm"
        />
      </label>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
      <button
        type="submit"
        disabled={loading}
        className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
      >
        {loading ? "Uploading…" : "Import legacy file"}
      </button>
    </form>
  );
}