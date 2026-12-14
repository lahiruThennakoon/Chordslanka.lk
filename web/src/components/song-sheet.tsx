"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChordDiagrams } from "@/components/chord-diagrams";
import { ChordSheet } from "@/components/chord-sheet";
import { listChords } from "@/lib/chord-token";
import type { SongLine } from "@/lib/song-content";
import {
  capoFretFor,
  capoFrets,
  capoView,
  easyCapoFret,
  fretForShapeFamily,
  isOpenShapeKey,
  shapeFamilyOf,
  type CapoMode,
} from "@/lib/capo";
import {
  saveCapoMode,
  saveShapeFamily,
  useSavedCapoMode,
  useSavedShapeFamily,
} from "@/lib/capo-mode";
import { transposeChordRow } from "@/lib/transpose";

const DEFAULT_FONT_PX = 17;
const MIN_FONT_PX = 12;
const MAX_FONT_PX = 28;
const DEFAULT_SPEED = 4;
const MAX_SPEED = 10;

/** Pixels per second at each speed step: slow enough for a ballad at 1. */
function scrollRate(speed: number): number {
  return 6 + speed * 7;
}

const buttonClass =
  "flex h-9 min-w-9 items-center justify-center rounded-md border border-zinc-300 bg-white px-2 text-sm font-semibold text-zinc-800 hover:bg-zinc-100 disabled:opacity-40 disabled:hover:bg-white";
const statClass = "rounded-xl border border-zinc-200 bg-white px-4 py-2";
const labelClass =
  "text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500";

/** The chord sheet with the tools a player uses while reading it. */
export function SongSheet({
  lines,
  keySignature,
  beat,
  capo,
}: {
  lines: SongLine[];
  keySignature: string | null;
  beat: string | null;
  capo: number | null;
}) {
  const [semitones, setSemitones] = useState(0);
  const writtenCapo = capo && capo > 0 ? capo : 0;
  // The page opens the way this player last chose, or as the sheet was written.
  // A fret picked by hand holds for this song only, unless the player keeps
  // its shapes as their own.
  const savedMode = useSavedCapoMode();
  const savedFamily = useSavedShapeFamily();
  const [customFret, setCustomFret] = useState<number | null>(null);
  const [fontPx, setFontPx] = useState(DEFAULT_FONT_PX);
  const [columns, setColumns] = useState(false);
  const [scrolling, setScrolling] = useState(false);
  const [speed, setSpeed] = useState(DEFAULT_SPEED);
  const speedRef = useRef(speed);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  // Without a stated key, the first chord is the nearest thing to one.
  const originalKey = useMemo(
    () => keySignature ?? listChords(lines.map((line) => line.chords ?? ""))[0] ?? "",
    [keySignature, lines],
  );
  // The easiest capo is worked out for the key the song is in right now, so it
  // follows the transposer.
  const easyFret = useMemo(() => {
    const sounding = writtenCapo + semitones;
    const rows = lines.map((line) =>
      line.chords ? transposeChordRow(line.chords, sounding) : "",
    );
    return easyCapoFret(listChords(rows));
  }, [lines, writtenCapo, semitones]);
  // The player's own shapes land on a different fret for each key.
  // They are only offered where they come out as open chords: a player who
  // likes Dm shapes has no use for the F shapes a major song would get.
  const familyFret =
    savedFamily === null
      ? null
      : fretForShapeFamily(capoView(originalKey, writtenCapo, semitones, 0).soundingKey, savedFamily);
  const shapesFret =
    familyFret !== null &&
    isOpenShapeKey(capoView(originalKey, writtenCapo, semitones, familyFret).shapeKey)
      ? familyFret
      : null;
  const mode: CapoMode =
    customFret !== null
      ? "custom"
      : savedMode === "shapes" && shapesFret === null
        ? "original"
        : savedMode;
  const capoFret = capoFretFor(
    mode,
    writtenCapo,
    easyFret,
    mode === "shapes" ? (shapesFret ?? 0) : (customFret ?? 0),
  );
  // The shapes each fret gives, for the picker: "Fret 5 · Am shapes".
  const shapeNames = Array.from(
    { length: 12 },
    (_, fret) => capoView(originalKey, writtenCapo, semitones, fret).shapeKey.split(" ")[0] ?? "",
  );
  const chooseMode = (next: CapoMode) => {
    setCustomFret(null);
    saveCapoMode(next);
  };
  // A mode that would do the same as "Original" is not offered separately.
  const modes: { mode: CapoMode; label: string; fret: number }[] = [
    { mode: "original", label: "Original", fret: writtenCapo },
    ...(easyFret !== writtenCapo ? [{ mode: "easy" as const, label: "Easy", fret: easyFret }] : []),
    ...(writtenCapo > 0 ? [{ mode: "none" as const, label: "No capo", fret: 0 }] : []),
    ...(shapesFret !== null
      ? [{ mode: "shapes" as const, label: `My ${shapeNames[shapesFret]} shapes`, fret: shapesFret }]
      : []),
  ];
  // Only open shapes are worth keeping for every song; nobody wants Gm shapes everywhere.
  const customFamily =
    mode === "custom" && isOpenShapeKey(shapeNames[capoFret] ?? "")
      ? shapeFamilyOf(shapeNames[capoFret] ?? "")
      : null;
  const activeMode =
    mode === "custom" ? null : modes.some((option) => option.mode === mode) ? mode : "original";

  // Keys are spelled the way players write them: Bb in F, not A#.
  const view = useMemo(
    () => capoView(originalKey, writtenCapo, semitones, capoFret),
    [originalKey, writtenCapo, semitones, capoFret],
  );
  const keyLabel = view.soundingKey || "—";
  const { chordShift, flats } = view;

  const shown = useMemo(
    () =>
      chordShift % 12 === 0
        ? lines
        : lines.map((line) =>
            line.chords
              ? { ...line, chords: transposeChordRow(line.chords, chordShift, flats) }
              : line,
          ),
    [lines, chordShift, flats],
  );
  const chords = useMemo(
    () => listChords(shown.map((line) => line.chords ?? "")),
    [shown],
  );

  useEffect(() => {
    if (!scrolling) return;

    const sheet = sheetRef.current;
    if (!sheet) return;

    // Auto-scroll covers the lyrics and nothing else. The sheet has ended once
    // its last line is on screen.
    const ended = () => sheet.getBoundingClientRect().bottom <= window.innerHeight - 16;

    // Start with the first line just under the tools, unless the player is
    // already part-way through the lyrics.
    const under = (toolbarRef.current?.offsetHeight ?? 0) + 24;
    const top = sheet.getBoundingClientRect().top;
    if (top > under || ended()) window.scrollBy(0, top - under);

    let frame = 0;
    let last = performance.now();
    let carry = 0;

    const step = (now: number) => {
      carry += ((now - last) / 1000) * scrollRate(speedRef.current);
      last = now;
      const whole = Math.floor(carry);
      if (whole > 0) {
        carry -= whole;
        window.scrollBy(0, whole);
      }
      const page = document.documentElement;
      if (ended() || window.innerHeight + window.scrollY >= page.scrollHeight - 1) {
        setScrolling(false);
        return;
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);

    // Taking over by hand should stop the page moving on its own.
    const stop = () => setScrolling(false);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchmove", stop, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
    };
  }, [scrolling]);

  const shift = (delta: number) =>
    setSemitones((value) => (((value + delta + 6) % 12) + 12) % 12 - 6);

  return (
    <>
      <dl className="mt-6 flex flex-wrap gap-2.5 text-sm">
        <div className={statClass}>
          <dt className={labelClass}>Key</dt>
          <dd className="mt-0.5 font-semibold text-zinc-900">{keyLabel}</dd>
        </div>
        {beat ? (
          <div className={statClass}>
            <dt className={labelClass}>Beat</dt>
            <dd className="mt-0.5 font-mono font-semibold text-zinc-900">{beat}</dd>
          </div>
        ) : null}
        <div className={statClass}>
          <dt className={labelClass}>
            <label htmlFor="capo-fret">Capo</label>
          </dt>
          <dd className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {/* With nothing to choose between, the fret picker alone is enough. */}
            {modes.length > 1 ? (
            <span role="group" aria-label="Chords for" className="flex rounded-lg border border-zinc-200 p-0.5">
              {modes.map((option) => (
                <button
                  key={option.mode}
                  type="button"
                  onClick={() => chooseMode(option.mode)}
                  aria-pressed={activeMode === option.mode}
                  title={
                    option.mode === "original"
                      ? "The chords as the sheet was written"
                      : option.mode === "easy"
                        ? "The capo position with the most open chords"
                        : option.mode === "shapes"
                          ? "The shapes you chose, on whichever fret this key needs"
                          : "The chords as they sound, with no capo"
                  }
                  className={`rounded-md px-2.5 py-1 text-[13px] font-semibold ${
                    activeMode === option.mode
                      ? "bg-accent text-onaccent"
                      : "text-zinc-700 hover:bg-zinc-100"
                  }`}
                >
                  {option.label}
                  {option.mode !== "none" && option.fret > 0 ? (
                    <span className="ml-1 font-normal opacity-80">· capo {option.fret}</span>
                  ) : null}
                </button>
              ))}
            </span>
            ) : null}
            <select
              id="capo-fret"
              value={capoFret}
              aria-label="Capo fret"
              onChange={(event) => setCustomFret(Number(event.target.value))}
              className="-ml-1 cursor-pointer rounded-md bg-transparent py-0.5 pl-1 pr-1 font-semibold text-zinc-900 outline-none hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-rose-600"
            >
              {capoFrets(writtenCapo, capoFret).map((fret) => (
                <option key={fret} value={fret} className="bg-white text-zinc-900">
                  {fret === 0 ? "No capo" : `Fret ${fret}`}
                  {shapeNames[fret] ? ` · ${shapeNames[fret]} shapes` : ""}
                  {fret > 0 && fret === writtenCapo ? " (original)" : ""}
                </option>
              ))}
            </select>
            {customFamily !== null ? (
              <button
                type="button"
                onClick={() => {
                  saveShapeFamily(customFamily);
                  setCustomFret(null);
                }}
                title="Open every song in these shapes, on whichever fret its key needs"
                className="rounded-md border border-zinc-300 px-2.5 py-1 text-[13px] font-semibold text-zinc-800 hover:border-accent hover:bg-zinc-100"
              >
                Always use {shapeNames[capoFret]} shapes
              </button>
            ) : null}
          </dd>
        </div>
      </dl>

      <ChordDiagrams chords={chords} />
      <div
        ref={toolbarRef}
        role="toolbar"
        aria-label="Sheet tools"
        className="sticky top-2 z-10 mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border border-zinc-200 bg-white/95 px-3 py-2.5 shadow-md shadow-zinc-900/5 backdrop-blur print:hidden"
      >
        <div className="flex items-center gap-2">
          <span className={labelClass}>Transpose</span>
          <button
            type="button"
            onClick={() => shift(-1)}
            aria-label="Transpose down a semitone"
            className={buttonClass}
          >
            −
          </button>
          <span className="min-w-14 text-center leading-tight">
            <span className="block font-mono text-sm font-bold text-rose-700">
              {keyLabel.split(" ")[0]}
            </span>
            <span className="block text-[11px] text-zinc-500">
              {semitones === 0
                ? "Original"
                : `${semitones > 0 ? "+" : "−"}${Math.abs(semitones)}`}
            </span>
          </span>
          <button
            type="button"
            onClick={() => shift(1)}
            aria-label="Transpose up a semitone"
            className={buttonClass}
          >
            +
          </button>
          <button
            type="button"
            onClick={() => setSemitones(0)}
            disabled={semitones === 0}
            className="px-1 text-sm font-medium text-zinc-600 hover:text-zinc-900 disabled:opacity-40"
          >
            Reset
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className={labelClass}>Text</span>
          <button
            type="button"
            onClick={() => setFontPx((px) => Math.max(MIN_FONT_PX, px - 1))}
            disabled={fontPx <= MIN_FONT_PX}
            aria-label="Smaller text"
            className={buttonClass}
          >
            A−
          </button>
          <button
            type="button"
            onClick={() => setFontPx((px) => Math.min(MAX_FONT_PX, px + 1))}
            disabled={fontPx >= MAX_FONT_PX}
            aria-label="Larger text"
            className={buttonClass}
          >
            A+
          </button>
          <button
            type="button"
            onClick={() => setFontPx(DEFAULT_FONT_PX)}
            disabled={fontPx === DEFAULT_FONT_PX}
            aria-label="Reset text size"
            title="Reset text size"
            className={buttonClass}
          >
            ↺
          </button>
          <button
            type="button"
            onClick={() => setColumns((value) => !value)}
            aria-pressed={columns}
            aria-label="Two columns"
            title="Two columns"
            className={
              columns
                ? "hidden h-9 min-w-9 items-center justify-center rounded-md border border-accent bg-accent px-2 text-onaccent hover:bg-accent-strong lg:flex"
                : `${buttonClass} hidden lg:flex`
            }
          >
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="1.5" />
              <path d="M8 2.75v10.5" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Print"
            title="Print"
            className={buttonClass}
          >
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M4.5 6V2.5h7V6M4.5 11.5h-2v-5h11v5h-2" />
              <rect x="4.5" y="9.5" width="7" height="4" />
            </svg>
          </button>
        </div>

        <div className="flex items-center gap-2 sm:ml-auto">
          <button
            type="button"
            onClick={() => setScrolling((value) => !value)}
            aria-pressed={scrolling}
            className="flex h-9 items-center gap-2 rounded-md bg-accent px-4 text-sm font-semibold text-onaccent hover:bg-accent-strong"
          >
            <span aria-hidden>{scrolling ? "❚❚" : "▶"}</span>
            {scrolling ? "Pause" : "Auto-scroll"}
          </button>
          <button
            type="button"
            onClick={() => setSpeed((value) => Math.max(1, value - 1))}
            disabled={speed <= 1}
            aria-label="Scroll slower"
            className={buttonClass}
          >
            −
          </button>
          <span className="min-w-10 text-center leading-tight">
            <span className="block text-sm font-bold text-zinc-900">{speed}</span>
            <span className="block text-[11px] text-zinc-500">speed</span>
          </span>
          <button
            type="button"
            onClick={() => setSpeed((value) => Math.min(MAX_SPEED, value + 1))}
            disabled={speed >= MAX_SPEED}
            aria-label="Scroll faster"
            className={buttonClass}
          >
            +
          </button>
        </div>
      </div>

      <article
        ref={sheetRef}
        className={`mt-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-8 print:static print:mt-6 print:w-auto print:translate-x-0 print:border-0 print:p-0 print:shadow-none ${
          // Two columns need more room than the reading width gives.
          columns
            ? "lg:relative lg:left-1/2 lg:w-[min(76rem,calc(100vw-3rem))] lg:-translate-x-1/2"
            : ""
        }`}
      >
        <ChordSheet lines={shown} size="reading" fontSizePx={fontPx} columns={columns} />
      </article>
    </>
  );
}
