"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import type { SongLine } from "@/lib/song-content";
import { parseTypedChordSheet } from "@/lib/typed-chord-sheet";

const EXAMPLE = `CHORUS
        C         G      E
වළා තීරයෙන් එහා කොහේද ලෝකයක්
Am             G        C
සොයා ඇඳෙන් පැතුම් බිඟුන්

INTER
| G | - | Am | - | G | - | C | - |`;

const buttonClass =
  "rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50 disabled:opacity-50";

function isFilled(line: SongLine): boolean {
  return Boolean(line.lyric.trim() || line.chords?.trim());
}

/**
 * Paste a sheet as text and turn it into lines: added after what is already
 * there, or in place of it.
 */
export function PasteSheetPanel({
  lines,
  onChange,
}: {
  lines: SongLine[];
  onChange: Dispatch<SetStateAction<SongLine[]>>;
}) {
  const [sheet, setSheet] = useState("");
  const [confirmReplace, setConfirmReplace] = useState(false);

  const pasted = parseTypedChordSheet(sheet).lines;
  const existing = lines.filter(isFilled).length;

  function load(mode: "replace" | "append") {
    if (pasted.length === 0) return;
    onChange((prev) => (mode === "append" ? [...prev.filter(isFilled), ...pasted] : pasted));
    setSheet("");
    setConfirmReplace(false);
  }

  return (
    <div className="rounded-md border border-zinc-200 bg-white p-4">
      <label className="block text-sm font-medium">
        Paste lines <span className="font-normal text-zinc-500">(optional)</span>
        <span className="mt-1 block text-xs font-normal text-zinc-500">
          Each chord row on the line above its lyric. Section names (INTRO,
          CHORUS, VERSE 1) and bar rows go on their own lines; a line of three
          dashes (---) becomes a section break. Write BAR after a chord row
          (G D C D G BAR) to draw it as bars.
        </span>
        <textarea
          value={sheet}
          onChange={(e) => {
            setSheet(e.target.value);
            setConfirmReplace(false);
          }}
          placeholder={EXAMPLE}
          rows={8}
          spellCheck={false}
          className="mt-1 w-full whitespace-pre rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-sm leading-relaxed"
        />
      </label>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {existing === 0 ? (
          <button
            type="button"
            onClick={() => load("replace")}
            disabled={pasted.length === 0}
            className={buttonClass}
          >
            Load into lines
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => load("append")}
              disabled={pasted.length === 0}
              className={buttonClass}
            >
              Add after existing lines
            </button>
            {confirmReplace ? (
              <button
                type="button"
                onClick={() => load("replace")}
                className="rounded-md border border-red-300 bg-red-50 px-3 py-1.5 text-sm text-red-700 hover:bg-red-100"
              >
                Yes, discard the {existing} existing {existing === 1 ? "line" : "lines"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReplace(true)}
                disabled={pasted.length === 0}
                className={buttonClass}
              >
                Replace all lines
              </button>
            )}
          </>
        )}
        {pasted.length > 0 ? (
          <span className="text-xs text-zinc-500">
            {pasted.length} {pasted.length === 1 ? "line" : "lines"} read
          </span>
        ) : null}
      </div>
    </div>
  );
}
