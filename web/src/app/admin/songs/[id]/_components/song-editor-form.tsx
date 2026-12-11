"use client";

import Link from "next/link";
import { useState } from "react";
import { ChordSheet } from "@/components/chord-sheet";
import type { EditableSongStatus } from "@/server/services/update-song";
import {
  DIVIDER_LINE,
  emptySongContent,
  isDividerLine,
  type SongContent,
  type SongLine,
} from "@/lib/song-content";
import { saveSongEditorAction } from "../actions";
import {
  SongExtractionPanel,
  type SongExtractionPanelProps,
} from "./song-extraction-panel";

/** Only the handle arms dragging, so the text inputs stay selectable. */
function DragHandle({ onGrab }: { onGrab: (grabbed: boolean) => void }) {
  return (
    <span
      onMouseDown={() => onGrab(true)}
      onMouseUp={() => onGrab(false)}
      onTouchStart={() => onGrab(true)}
      onTouchEnd={() => onGrab(false)}
      title="Drag to reorder"
      aria-hidden
      className="cursor-grab select-none px-1 text-sm leading-none text-zinc-400 active:cursor-grabbing"
    >
      ⠿
    </span>
  );
}

function MoveControls({
  index,
  total,
  onMove,
}: {
  index: number;
  total: number;
  onMove: (index: number, delta: number) => void;
}) {
  const buttonClass =
    "rounded border border-zinc-300 px-2 py-0.5 text-xs text-zinc-700 hover:bg-zinc-100 disabled:opacity-40 disabled:hover:bg-transparent";
  return (
    <span className="flex gap-1">
      <button
        type="button"
        onClick={() => onMove(index, -1)}
        disabled={index === 0}
        title="Move up"
        aria-label="Move up"
        className={buttonClass}
      >
        ↑
      </button>
      <button
        type="button"
        onClick={() => onMove(index, 1)}
        disabled={index === total - 1}
        title="Move down"
        aria-label="Move down"
        className={buttonClass}
      >
        ↓
      </button>
    </span>
  );
}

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
  initialKey: string | null;
  sourceExtraction: Omit<SongExtractionPanelProps, "songId" | "onLoadLines"> | null;
};

export function SongEditorForm({
  songId,
  title,
  artistDisplayName,
  contributorName,
  initialContent,
  initialStatus,
  initialKey,
  sourceExtraction,
}: SongEditorFormProps) {
  const [lines, setLines] = useState<SongLine[]>(
    initialContent.lines.length > 0 ? initialContent.lines : [{ lyric: "", chords: "" }],
  );
  const [status, setStatus] = useState<EditableSongStatus>(initialStatus);
  const [keySignature, setKeySignature] = useState(initialKey ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastSavedStatus, setLastSavedStatus] =
    useState<EditableSongStatus>(initialStatus);
  const [showPreview, setShowPreview] = useState(true);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  function updateLine(index: number, patch: Partial<SongLine>) {
    setLines((prev) =>
      prev.map((line, i) => (i === index ? { ...line, ...patch } : line)),
    );
  }

  function addLine() {
    setLines((prev) => [...prev, { lyric: "", chords: "" }]);
  }

  function insertAfter(index: number, line: SongLine) {
    setLines((prev) => [
      ...prev.slice(0, index + 1),
      line,
      ...prev.slice(index + 1),
    ]);
  }

  function addDivider() {
    setLines((prev) => [...prev, { lyric: DIVIDER_LINE }]);
  }

  function moveLineTo(from: number, to: number) {
    if (from === to) return;
    setLines((prev) => {
      if (from < 0 || from >= prev.length || to < 0 || to >= prev.length) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }

  function moveLine(index: number, delta: number) {
    setLines((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function removeLine(index: number) {
    setLines((prev) => prev.filter((_, i) => i !== index));
  }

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
      keySignature: keySignature.trim() || undefined,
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
        : "Could not save. Check your content and try again.",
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
        <label className="text-sm font-medium">
          Key
          <input
            value={keySignature}
            onChange={(e) => setKeySignature(e.target.value)}
            placeholder="e.g. C"
            className="mt-1 block w-28 rounded-md border border-zinc-300 px-3 py-2 text-sm"
          />
        </label>
      </div>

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

      <div className="flex flex-wrap gap-4">
        <button
          type="button"
          onClick={() => addLine()}
          className="text-sm text-zinc-700 underline hover:text-zinc-900"
        >
          Add line
        </button>
        <button
          type="button"
          onClick={() => addDivider()}
          className="text-sm text-zinc-700 underline hover:text-zinc-900"
        >
          Add section break
        </button>
      </div>
      <div className="space-y-4">
        {lines.map((line, index) => {
          const isDivider = isDividerLine(line.lyric) && !line.chords?.trim();
          return (
            <div
              key={index}
              draggable={draggingIndex === index}
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = "move";
                // Firefox ignores a drag that carries no payload.
                e.dataTransfer.setData("text/plain", String(index));
              }}
              onDragOver={(e) => {
                if (draggingIndex === null) return;
                e.preventDefault();
                setDropIndex(index);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (draggingIndex !== null) moveLineTo(draggingIndex, index);
                setDraggingIndex(null);
                setDropIndex(null);
              }}
              onDragEnd={() => {
                setDraggingIndex(null);
                setDropIndex(null);
              }}
              className={`rounded-md border p-3 ${
                isDivider
                  ? "border-dashed border-zinc-300 bg-zinc-50"
                  : "border-zinc-200 bg-white"
              } ${draggingIndex === index ? "opacity-50" : ""} ${
                dropIndex === index && draggingIndex !== index
                  ? "ring-2 ring-emerald-500"
                  : ""
              }`}
            >
              {isDivider ? (
                <div className="flex items-center gap-3">
                  <hr className="flex-1 border-zinc-400" />
                  <span className="text-xs uppercase tracking-wide text-zinc-500">
                    Section break
                  </span>
                  <hr className="flex-1 border-zinc-400" />
                </div>
              ) : (
                <div className="space-y-2">
                  <input
                    value={line.chords ?? ""}
                    onChange={(e) => updateLine(index, { chords: e.target.value })}
                    placeholder="Chords (e.g. Am  G  F)"
                    className="w-full font-mono text-sm text-emerald-800"
                  />
                  <input
                    value={line.lyric}
                    onChange={(e) => updateLine(index, { lyric: e.target.value })}
                    placeholder="Lyric line"
                    className="w-full font-mono text-sm"
                  />
                </div>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-4">
                <DragHandle onGrab={(grabbed) => setDraggingIndex(grabbed ? index : null)} />
                <MoveControls
                  index={index}
                  total={lines.length}
                  onMove={moveLine}
                />
                <button
                  type="button"
                  onClick={() => insertAfter(index, { lyric: "", chords: "" })}
                  className="text-xs text-zinc-600 hover:underline"
                >
                  Add line below
                </button>
                {isDivider ? null : (
                  <button
                    type="button"
                    onClick={() => insertAfter(index, { lyric: DIVIDER_LINE })}
                    className="text-xs text-zinc-600 hover:underline"
                  >
                    Add section break below
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removeLine(index)}
                  className="text-xs text-red-600 hover:underline"
                >
                  {isDivider ? "Remove" : "Remove line"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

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