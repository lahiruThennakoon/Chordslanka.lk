"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChordSheet } from "@/components/chord-sheet";
import { listChords } from "@/lib/chord-token";
import type { SongLine } from "@/lib/song-content";
import { keyUsesFlats, transposeChordRow, transposeKeyLabel } from "@/lib/transpose";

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
const labelClass =
  "text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500";

/** The chord sheet with the tools a player uses while reading it. */
export function SongSheet({
  lines,
  keySignature,
  beat,
  tempoBpm,
  capo,
}: {
  lines: SongLine[];
  keySignature: string | null;
  beat: string | null;
  tempoBpm: number | null;
  capo: number | null;
}) {
  const [semitones, setSemitones] = useState(0);
  const [fontPx, setFontPx] = useState(DEFAULT_FONT_PX);
  const [columns, setColumns] = useState(false);
  const [scrolling, setScrolling] = useState(false);
  const [speed, setSpeed] = useState(DEFAULT_SPEED);
  const speedRef = useRef(speed);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  // Without a stated key, the first chord is the nearest thing to one.
  const originalKey = useMemo(
    () => keySignature ?? listChords(lines.map((line) => line.chords ?? ""))[0] ?? "",
    [keySignature, lines],
  );
  // Spell the new key the way players write it: Bb in F, not A#.
  const flats = keyUsesFlats(transposeKeyLabel(originalKey, semitones));
  const keyLabel = transposeKeyLabel(originalKey, semitones, flats) || "—";

  const shown = useMemo(
    () =>
      semitones === 0
        ? lines
        : lines.map((line) =>
            line.chords
              ? { ...line, chords: transposeChordRow(line.chords, semitones, flats) }
              : line,
          ),
    [lines, semitones, flats],
  );
  const chords = useMemo(
    () => listChords(shown.map((line) => line.chords ?? "")),
    [shown],
  );

  useEffect(() => {
    if (!scrolling) return;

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
      if (window.innerHeight + window.scrollY >= page.scrollHeight - 1) {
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
      <dl className="mt-6 flex flex-wrap items-start gap-x-8 gap-y-4 text-sm">
        <div>
          <dt className={labelClass}>Key</dt>
          <dd className="mt-1.5 font-semibold text-zinc-900">{keyLabel}</dd>
        </div>
        {beat ? (
          <div>
            <dt className={labelClass}>Beat</dt>
            <dd className="mt-1.5 font-semibold text-zinc-900">{beat}</dd>
          </div>
        ) : null}
        {tempoBpm ? (
          <div>
            <dt className={labelClass}>Tempo</dt>
            <dd className="mt-1.5 font-semibold text-zinc-900">
              {tempoBpm} <span className="font-normal text-zinc-500">BPM</span>
            </dd>
          </div>
        ) : null}
        {capo ? (
          <div>
            <dt className={labelClass}>Capo</dt>
            <dd className="mt-1.5 font-semibold text-zinc-900">
              <span className="font-normal text-zinc-500">Fret</span> {capo}
            </dd>
          </div>
        ) : null}
        {chords.length > 0 ? (
          <div className="min-w-0 flex-1">
            <dt className={labelClass}>Chords in this song</dt>
            <dd className="mt-1.5 flex flex-wrap gap-1.5">
              {chords.map((chord) => (
                <span
                  key={chord}
                  className="rounded-md bg-white px-2 py-0.5 font-mono text-[13px] font-semibold text-rose-700 ring-1 ring-zinc-200"
                >
                  {chord}
                </span>
              ))}
            </dd>
          </div>
        ) : null}
      </dl>

      <div
        role="toolbar"
        aria-label="Sheet tools"
        className="sticky top-2 z-10 mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border border-zinc-200 bg-white/95 px-3 py-2.5 shadow-sm backdrop-blur print:hidden"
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
                ? "hidden h-9 min-w-9 items-center justify-center rounded-md border border-rose-700 bg-rose-700 px-2 text-white hover:bg-rose-800 lg:flex"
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
            className="flex h-9 items-center gap-2 rounded-md bg-rose-700 px-4 text-sm font-semibold text-white hover:bg-rose-800"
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
        className={`mt-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-8 print:static print:mt-6 print:w-auto print:translate-x-0 print:border-0 print:p-0 print:shadow-none ${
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
