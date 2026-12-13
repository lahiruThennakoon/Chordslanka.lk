"use client";

import Link from "next/link";
import { useState } from "react";
import { ChordSheet } from "@/components/chord-sheet";
import type { EditableSongStatus } from "@/server/services/update-song";
import {
  emptySongContent,
  type SongContent,
  type SongLine,
} from "@/lib/song-content";
import { songDetailsErrorText, type SongDetailsError } from "@/lib/song-details";
import {
  SongDetailsFields,
  type SongDetailsFormValue,
} from "../../_components/song-details-fields";
import { PasteSheetPanel } from "../../_components/paste-sheet-panel";
import { SongLinesEditor } from "../../_components/song-lines-editor";
import { saveSongEditorAction } from "../actions";
import {
  SongExtractionPanel,
  type SongExtractionPanelProps,
} from "./song-extraction-panel";

const statusOptions: { value: EditableSongStatus; label: string }[] = [
  { value: "published", label: "Published" },
  { value: "hidden", label: "Hidden" },
  { value: "draft", label: "Draft" },
  { value: "removed", label: "Removed" },
];

type SongEditorFormProps = {
  songId: string;
  title: string;
  artistDisplayName: string | null;
  contributorName: string | null;
  initialContent: SongContent;
  initialStatus: EditableSongStatus;
  initialDetails: SongDetailsFormValue;
  sourceExtraction: Omit<SongExtractionPanelProps, "songId" | "onLoadLines"> | null;
};

export function SongEditorForm({
  songId,
  title,
  artistDisplayName,
  contributorName,
  initialContent,
  initialStatus,
  initialDetails,
  sourceExtraction,
}: SongEditorFormProps) {
  const [lines, setLines] = useState<SongLine[]>(
    initialContent.lines.length > 0 ? initialContent.lines : [{ lyric: "", chords: "" }],
  );
  const [status, setStatus] = useState<EditableSongStatus>(initialStatus);
  const [details, setDetails] = useState(initialDetails);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastSavedStatus, setLastSavedStatus] =
    useState<EditableSongStatus>(initialStatus);
  const [showPreview, setShowPreview] = useState(true);
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    const content: SongContent = {
      version: 1,
      lines: lines.filter((l) => l.lyric.trim() || (l.chords?.trim() ?? "")),
    };
    const result = await saveSongEditorAction(songId, {
      content: content.lines.length > 0 ? content : emptySongContent,
      status,
      details,
    });
    setSaving(false);
    if (result.ok) {
      setLastSavedStatus(status);
      setMessage(
        status === "published"
          ? "Saved. You can open the public page preview."
          : `Saved. Public preview is only available when status is Published (currently ${status}).`,
      );
      return;
    }
    setError(
      result.error === "unauthorized"
        ? "Session expired. Sign in again."
        : (songDetailsErrorText[result.error as SongDetailsError] ??
            "Could not save. Check your content and try again."),
    );
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)} className="space-y-6">
      <div className="rounded-md border border-zinc-200 bg-white p-4">
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="mt-1 text-sm text-zinc-600">
          {artistDisplayName ?? "Unknown artist"}
          {contributorName ? (
            <>
              {" "}
              · Contributor: <span className="text-zinc-800">{contributorName}</span>
            </>
          ) : null}
        </p>
        {status === "published" && contributorName ? (
          <p className="mt-2 text-xs text-zinc-500">
            Contributor is shown on the public song page when status is Published.
          </p>
        ) : null}
      </div>

      {sourceExtraction ? (
        <SongExtractionPanel
          songId={songId}
          {...sourceExtraction}
          onLoadLines={(next) =>
            setLines(
              next.length > 0 ? next : [{ lyric: "", chords: "" }],
            )
          }
        />
      ) : null}

      <div className="flex flex-wrap gap-4">
        <label className="text-sm font-medium">
          Status
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as EditableSongStatus)}
            className="mt-1 block rounded-md border border-zinc-300 px-3 py-2 text-sm"
          >
            {statusOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <SongDetailsFields value={details} onChange={setDetails} />

      <div className="rounded-md border border-zinc-200 bg-white p-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-medium">Preview</h2>
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="text-xs text-zinc-600 hover:underline"
          >
            {showPreview ? "Hide" : "Show"}
          </button>
        </div>
        {showPreview ? (
          <>
            <p className="mt-1 text-xs text-zinc-500">
              Exactly how the song page will render. The boxes below keep chords
              on a monospace grid for editing; Sinhala is not monospaced, so
              only this preview shows the true positions.
            </p>
            <ChordSheet lines={lines} className="mt-4" />
          </>
        ) : null}
      </div>

      <PasteSheetPanel lines={lines} onChange={setLines} />

      <SongLinesEditor lines={lines} onChange={setLines} />

      {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save song"}
        </button>
        {lastSavedStatus === "published" ? (
          <Link
            href={`/songs/${songId}`}
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm hover:bg-white"
            target="_blank"
            rel="noreferrer"
          >
            Preview public page
          </Link>
        ) : (
          <span
            className="cursor-not-allowed rounded-md border border-zinc-200 px-4 py-2 text-sm text-zinc-400"
            title="Set status to Published and save first"
          >
            Preview public page
          </span>
        )}
        <Link href="/admin/queue" className="px-4 py-2 text-sm text-zinc-600 hover:text-zinc-900">
          Back to queue
        </Link>
      </div>
      <p className="text-xs text-zinc-500">
        Public URL <code className="text-zinc-700">/songs/{songId}</code> only
        works after <strong>Save song</strong> with status{" "}
        <strong>Published</strong>. Draft, hidden, and removed show 404 to
        visitors.
      </p>
    </form>
  );
}