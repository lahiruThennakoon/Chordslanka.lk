"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChordSheet } from "@/components/chord-sheet";
import type { SongLine } from "@/lib/song-content";
import { parseTypedChordSheet } from "@/lib/typed-chord-sheet";
import { songDetailsErrorText } from "@/lib/song-details";
import {
  emptySongDetailsForm,
  SongDetailsFields,
} from "../../_components/song-details-fields";
import { SongLinesEditor } from "../../_components/song-lines-editor";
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
  empty_content: "Add at least one line first.",
  invalid_content: "The sheet could not be read. Check it and retry.",
  ...songDetailsErrorText,
};

const inputClass =
  "mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm";

export function NewSongForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [artistName, setArtistName] = useState("");
  const [contributorName, setContributorName] = useState("");
  const [details, setDetails] = useState(emptySongDetailsForm);
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [lines, setLines] = useState<SongLine[]>([{ lyric: "", chords: "" }]);
  const [sheet, setSheet] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filled = lines.filter((l) => l.lyric.trim() || (l.chords?.trim() ?? ""));
  const pasted = parseTypedChordSheet(sheet).lines;

  function loadPastedSheet(mode: "replace" | "append") {
    if (pasted.length === 0) return;
    setLines(mode === "append" ? [...filled, ...pasted] : pasted);
    setSheet("");
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const result = await createTypedSongAction({
        title,
        artistName,
        contributorName,
        details,
        status,
        content: { version: 1, lines: filled },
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
          Build the song line by line, or paste a whole sheet and adjust it.
          Nothing is uploaded or scanned, so the song is saved exactly as
          written.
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
      </div>

      <div>
        <SongDetailsFields value={details} onChange={setDetails} />
        <p className="mt-2 text-xs text-zinc-500">
          All four are optional. They are shown at the top of the song page.
        </p>
      </div>

      <div className="rounded-md border border-zinc-200 bg-white p-4">
        <label className="block text-sm font-medium">
          Paste a whole sheet <span className="font-normal text-zinc-500">(optional)</span>
          <span className="mt-1 block text-xs font-normal text-zinc-500">
            Each chord row on the line above its lyric. Section names (INTRO,
            CHORUS, VERSE 1) and bar rows go on their own lines; a line of
            three dashes (---) becomes a section break. Then load it into the
            lines below to edit.
          </span>
          <textarea
            value={sheet}
            onChange={(e) => setSheet(e.target.value)}
            placeholder={EXAMPLE}
            rows={8}
            spellCheck={false}
            className={`${inputClass} whitespace-pre font-mono leading-relaxed`}
          />
        </label>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => loadPastedSheet("replace")}
            disabled={pasted.length === 0}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50 disabled:opacity-50"
          >
            {filled.length > 0 ? "Replace lines with this sheet" : "Load into lines"}
          </button>
          {filled.length > 0 ? (
            <button
              type="button"
              onClick={() => loadPastedSheet("append")}
              disabled={pasted.length === 0}
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50 disabled:opacity-50"
            >
              Add after existing lines
            </button>
          ) : null}
          {pasted.length > 0 ? (
            <span className="text-xs text-zinc-500">
              {pasted.length} {pasted.length === 1 ? "line" : "lines"} read
            </span>
          ) : null}
        </div>
      </div>

      <div className="rounded-md border border-zinc-200 bg-white p-4">
        <h2 className="text-sm font-medium">Preview</h2>
        <p className="mt-1 text-xs text-zinc-500">
          Exactly how the song page will render. The boxes below keep chords on
          a monospace grid for editing; Sinhala is not monospaced, so only this
          preview shows the true positions.
        </p>
        {filled.length > 0 ? (
          <ChordSheet lines={lines} className="mt-4" />
        ) : (
          <p className="mt-4 text-sm text-zinc-400">No lines yet.</p>
        )}
      </div>

      <SongLinesEditor lines={lines} onChange={setLines} />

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
