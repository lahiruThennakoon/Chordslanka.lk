"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { DIVIDER_LINE, isDividerLine, type SongLine } from "@/lib/song-content";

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

/**
 * The line-by-line editor: one chord box and one lyric box per line, with
 * section breaks, reordering and removal.
 */
export function SongLinesEditor({
  lines,
  onChange: setLines,
}: {
  lines: SongLine[];
  onChange: Dispatch<SetStateAction<SongLine[]>>;
}) {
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

  return (
    <>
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
    </>
  );
}
