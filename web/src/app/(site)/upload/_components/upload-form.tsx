"use client";

import { useState } from "react";
import { TurnstileField } from "./turnstile-field";

const MAX_BYTES = 1 * 1024 * 1024;

const SUCCESS_MESSAGE =
  "You have successfully uploaded. Please use some time and check. It will appear with your name.";

type UploadFormProps = {
  turnstileSiteKey?: string;
  turnstileEnabled: boolean;
};

export function UploadForm({
  turnstileSiteKey,
  turnstileEnabled,
}: UploadFormProps) {
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [contributorName, setContributorName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  function onFileChange(f: File | null) {
    if (!f) {
      setFile(null);
      return;
    }
    if (f.size > MAX_BYTES) {
      setError("File must be 1 MB or smaller.");
      setFile(null);
      return;
    }
    setError(null);
    setFile(f);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Please choose a file.");
      return;
    }
    if (turnstileEnabled && !turnstileToken) {
      setError("Please complete the verification check.");
      return;
    }

    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.set("title", title);
    formData.set("artist", artist);
    formData.set("contributorName", contributorName);
    formData.set("file", file);
    if (turnstileToken) {
      formData.set("cf-turnstile-response", turnstileToken);
    }

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
      };

      if (res.status === 429) {
        setError(data.message ?? "Too many uploads. Try again later.");
        return;
      }
      if (res.status === 415) {
        setError(data.message ?? "That kind of file cannot be used. Send a photo, a PDF or a text file.");
        return;
      }
      if (res.status === 413) {
        setError("File must be 1 MB or smaller.");
        return;
      }
      if (!res.ok) {
        setError(
          data.error === "validation"
            ? "Please check title, artist, and contributor."
            : "Upload failed. Try again.",
        );
        return;
      }

      setSuccess(true);
      setTitle("");
      setArtist("");
      setContributorName("");
      setFile(null);
      setTurnstileToken(null);
    } catch {
      setError("Upload failed. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-sm text-emerald-900">
        <p className="font-medium">Thank you</p>
        <p className="mt-2">{SUCCESS_MESSAGE}</p>
        <button
          type="button"
          className="mt-4 text-sm font-medium text-emerald-800 underline"
          onClick={() => setSuccess(false)}
        >
          Upload another song
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)} className="space-y-4">
      <label className="block text-sm font-medium">
        Song title
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 font-normal outline-none focus:border-rose-600 focus:ring-4 focus:ring-rose-100"
        />
      </label>
      <label className="block text-sm font-medium">
        Artist
        <input
          required
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 font-normal outline-none focus:border-rose-600 focus:ring-4 focus:ring-rose-100"
        />
      </label>
      <label className="block text-sm font-medium">
        Contributor (your name)
        <input
          required
          value={contributorName}
          onChange={(e) => setContributorName(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 font-normal outline-none focus:border-rose-600 focus:ring-4 focus:ring-rose-100"
        />
      </label>
      <label className="block text-sm font-medium">
        File (chord sheet, max 1 MB)
        <input
          required
          type="file"
          className="mt-1.5 block w-full rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-3.5 py-4 text-sm font-normal file:mr-3 file:rounded-full file:border-0 file:bg-zinc-900 file:px-4 file:py-1.5 file:text-sm file:font-semibold file:text-zinc-50"
          onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
        />
      </label>
      {turnstileEnabled && turnstileSiteKey ? (
        <TurnstileField siteKey={turnstileSiteKey} onToken={setTurnstileToken} />
      ) : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-full bg-accent py-3 text-sm font-semibold text-onaccent hover:bg-accent-strong disabled:opacity-60"
      >
        {loading ? "Uploading…" : "Upload"}
      </button>
    </form>
  );
}