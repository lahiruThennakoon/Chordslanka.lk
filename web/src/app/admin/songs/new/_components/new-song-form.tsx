"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ChordSheet } from "@/components/chord-sheet";
import { parseTypedChordSheet } from "@/lib/typed-chord-sheet";
import { createTypedSongAction } from "../actions";

const EXAMPLE = `CHORUS
        C         G      E
වළා තීරයෙන් එහා කොහේද ලෝකයක්
Am             G        C
සොයා ඇඳෙන් පැතුම් බිඟුන්

INTER
| G | - | Am | - | G | - | C | - |`;

const errorText: Record<string, string> = {
  unauthorized: "You are signed out. Sign in again and retry.",
  missing_title: "Enter a title.",
  missing_artist: "Enter an artist.",
  empty_content: "Type or paste the chord sheet first.",
  invalid_content: "The sheet could not be read. Check it and retry.",
};

const inputClass =
  "mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm";

export function NewSongForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [artistName, setArtistName] = useState("");
  const [contributorName, setContributorName] = useState("");
  const [keySignature, setKeySignature] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [sheet, setSheet] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lines = useMemo(() => parseTypedChordSheet(sheet).lines, [sheet]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const result = await createTypedSongAction({
        title,
        artistName,
        contributorName,
        keySignature,
        status,
        sheet,
      });
      if (result.ok) {
        router.push(`/admin/songs/${result.songId}`);
        return;
      }
      setError(errorText[result.error] ?? "Could not save the song.");
    } catch {
      setError("Could not save the song. Check your connection and retry.");
    }
    setSaving(false);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">New song</h1>
        <p className="text-sm text-zinc-600">
          Type or paste the chord sheet as text. Nothing is uploaded or scanned,
          so the song is saved exactly as written.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Title
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-medium">
          Artist
          <input
            value={artistName}
            onChange={(e) => setArtistName(e.target.value)}
            required
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-medium">
          Contributor <span className="font-normal text-zinc-500">(optional)</span>
          <input
            value={contributorName}
            onChange={(e) => setContributorName(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-medium">
          Key <span className="font-normal text-zinc-500">(optional)</span>
          <input
            value={keySignature}
            onChange={(e) => setKeySignature(e.target.value)}
            placeholder="D major"
            className={inputClass}
          />
        </label>
      </div>

      <label className="block text-sm font-medium">
        Chord sheet
        <span className="mt-1 block text-xs font-normal text-zinc-500">
          Put each chord row on the line above its lyric, with each chord over
          the syllable it falls on. Section names (INTRO, CHORUS, VERSE 1) and
          bar rows go on their own lines. A line of three dashes (---) draws a
          divider.
        </span>
        <textarea
          value={sheet}
          onChange={(e) => setSheet(e.target.value)}
          placeholder={EXAMPLE}
          rows={18}
          spellCheck={false}
          className={`${inputClass} whitespace-pre font-mono leading-relaxed`}
        />
      </label>

      <div className="rounded-md border border-zinc-200 bg-white p-4">
        <h2 className="text-sm font-medium">Preview</h2>
        <p className="mt-1 text-xs text-zinc-500">
          How the song page will render. Sinhala is not monospaced, so check
          chord positions here, not in the box above.
        </p>
        {lines.length > 0 ? (
          <ChordSheet lines={lines} className="mt-4" />
        ) : (
          <p className="mt-4 text-sm text-zinc-400">Nothing typed yet.</p>
        )}
      </div>

      <label className="block text-sm font-medium sm:max-w-xs">
        Status
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as "draft" | "published")}
          className={inputClass}
        >
          <option value="draft">Draft (not visible to visitors)</option>
          <option value="published">Published</option>
        </select>
      </label>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
        >
          {saving ? "Saving…" : "Create song"}
        </button>
        <Link
          href="/admin/songs"
          className="px-4 py-2 text-sm text-zinc-600 hover:text-zinc-900"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
