"use client";

import { useState, useSyncExternalStore } from "react";
import {
  chordNotes,
  chordPitchClasses,
  guitarShape,
  parseChord,
  type GuitarShape,
  type ParsedChord,
} from "@/lib/chord-shapes";

// Theme colours, so the diagrams follow light and dark.
const ROSE = "var(--color-rose-700)";
const INK = "var(--color-zinc-800)";
const GRID = "var(--color-zinc-400)";
// A keyboard keeps its own colours whatever the theme.
const KEY_WHITE = "#fafafa";
const KEY_BLACK = "#27272a";
const KEY_EDGE = "#a1a1aa";
const KEY_DOT = "#be123c";

const STRING_GAP = 12;
const FRET_GAP = 18;
const LEFT = 15;
const TOP = 24;

function GuitarDiagram({
  chord,
  shape,
}: {
  chord: ParsedChord;
  shape: GuitarShape;
}) {
  const fretted = shape.frets.filter((fret) => fret > 0);
  const highest = fretted.length > 0 ? Math.max(...fretted) : 1;
  const lowest = fretted.length > 0 ? Math.min(...fretted) : 1;
  // Shapes near the nut are drawn from the nut; higher ones from their lowest fret.
  const baseFret = highest <= 4 ? 1 : lowest;
  const rows = Math.max(4, highest - baseFret + 1);
  const bottom = TOP + rows * FRET_GAP;
  const right = LEFT + 5 * STRING_GAP;
  const x = (string: number) => LEFT + string * STRING_GAP;
  const y = (fret: number) => TOP + (fret - baseFret + 0.5) * FRET_GAP;

  const barre = shape.barre;
  const barreFrom =
    barre === null ? -1 : shape.frets.findIndex((fret) => fret >= barre);
  const spoken = shape.frets.map((fret) => (fret < 0 ? "x" : fret)).join(" ");

  return (
    <svg
      viewBox={`0 0 ${right + 22} ${bottom + 6}`}
      width={right + 22}
      height={bottom + 6}
      role="img"
      aria-label={`${chord.spoken} on guitar, frets from the low string: ${spoken}`}
    >
      {Array.from({ length: rows + 1 }, (_, row) => (
        <line
          key={`fret-${row}`}
          x1={LEFT}
          x2={right}
          y1={TOP + row * FRET_GAP}
          y2={TOP + row * FRET_GAP}
          stroke={row === 0 && baseFret === 1 ? INK : GRID}
          strokeWidth={row === 0 && baseFret === 1 ? 3 : 1}
        />
      ))}
      {shape.frets.map((_, string) => (
        <line
          key={`string-${string}`}
          x1={x(string)}
          x2={x(string)}
          y1={TOP}
          y2={bottom}
          stroke={GRID}
          strokeWidth={1}
        />
      ))}
      {baseFret > 1 ? (
        <text x={right + 6} y={TOP + FRET_GAP / 2 + 3} fontSize="9" fill={INK}>
          {baseFret}fr
        </text>
      ) : null}
      {barre !== null && barreFrom >= 0 ? (
        <rect
          x={x(barreFrom) - 4.5}
          y={y(barre) - 4.5}
          width={right - x(barreFrom) + 9}
          height={9}
          rx={4.5}
          fill={ROSE}
        />
      ) : null}
      {shape.frets.map((fret, string) => {
        if (fret < 0) {
          return (
            <text
              key={string}
              x={x(string)}
              y={TOP - 8}
              fontSize="9"
              textAnchor="middle"
              fill={GRID}
            >
              ×
            </text>
          );
        }
        if (fret === 0) {
          return (
            <circle
              key={string}
              cx={x(string)}
              cy={TOP - 11}
              r={3}
              fill="none"
              stroke={INK}
              strokeWidth={1.2}
            />
          );
        }
        if (fret === barre) return null;
        return (
          <circle
            key={string}
            cx={x(string)}
            cy={y(fret)}
            r={4.6}
            fill={ROSE}
          />
        );
      })}
    </svg>
  );
}

const WHITE_PITCHES = [0, 2, 4, 5, 7, 9, 11];
/** Each black key sits after this white key of its octave. */
const BLACK_KEYS = [
  { pitch: 1, after: 0 },
  { pitch: 3, after: 1 },
  { pitch: 6, after: 3 },
  { pitch: 8, after: 4 },
  { pitch: 10, after: 5 },
];
const KEY_WIDTH = 10;
const KEY_HEIGHT = 54;

function KeyboardDiagram({ chord }: { chord: ParsedChord }) {
  // Two octaves, so the chord reads from its root upwards without wrapping.
  const root = chordPitchClasses(chord)[0] ?? 0;
  const lit = new Set(
    chord.intervals.map((interval) => (root + interval) % 24),
  );

  return (
    <svg
      viewBox={`0 0 ${14 * KEY_WIDTH + 2} ${KEY_HEIGHT + 2}`}
      width={14 * KEY_WIDTH + 2}
      height={KEY_HEIGHT + 2}
      role="img"
      aria-label={`${chord.spoken} on keys: ${chordNotes(chord).join(", ")}`}
    >
      {[0, 1].flatMap((octave) =>
        WHITE_PITCHES.map((pitch, index) => {
          const left = 1 + (octave * 7 + index) * KEY_WIDTH;
          return (
            <g key={`white-${octave}-${pitch}`}>
              <rect
                x={left}
                y={1}
                width={KEY_WIDTH}
                height={KEY_HEIGHT}
                fill={KEY_WHITE}
                stroke={KEY_EDGE}
                strokeWidth={1}
              />
              {lit.has(octave * 12 + pitch) ? (
                <circle
                  cx={left + KEY_WIDTH / 2}
                  cy={KEY_HEIGHT - 8}
                  r={3.2}
                  fill={KEY_DOT}
                />
              ) : null}
            </g>
          );
        }),
      )}
      {[0, 1].flatMap((octave) =>
        BLACK_KEYS.map(({ pitch, after }) => {
          const left = 1 + (octave * 7 + after + 1) * KEY_WIDTH - 3;
          return (
            <g key={`black-${octave}-${pitch}`}>
              <rect x={left} y={1} width={6} height={33} fill={KEY_BLACK} />
              {lit.has(octave * 12 + pitch) ? (
                <circle cx={left + 3} cy={26} r={2.6} fill="#fda4af" />
              ) : null}
            </g>
          );
        }),
      )}
    </svg>
  );
}

const DIAGRAMS_KEY = "chordslanka:diagrams";
const diagramListeners = new Set<() => void>();

function subscribeDiagrams(listener: () => void): () => void {
  diagramListeners.add(listener);
  return () => diagramListeners.delete(listener);
}

function readDiagramsOpen(): boolean {
  try {
    return window.localStorage.getItem(DIAGRAMS_KEY) === "open";
  } catch {
    return false;
  }
}

/** Fallback for a browser without storage: the choice then lasts for this page. */
let diagramsOpenHere: boolean | null = null;

function setDiagramsOpen(open: boolean): void {
  diagramsOpenHere = open;
  try {
    window.localStorage.setItem(DIAGRAMS_KEY, open ? "open" : "closed");
  } catch {
    // Kept in memory only.
  }
  diagramListeners.forEach((listener) => listener());
}

/** Whether the player has the diagrams open. Closed on the server and until they say otherwise. */
function useDiagramsOpen(): boolean {
  return useSyncExternalStore(
    subscribeDiagrams,
    () => diagramsOpenHere ?? readDiagramsOpen(),
    () => false,
  );
}

type Instrument = "guitar" | "keys" | "none";

const INSTRUMENTS: { value: Instrument; label: string }[] = [
  { value: "guitar", label: "Guitar" },
  { value: "keys", label: "Keys" },
  { value: "none", label: "Names only" },
];

/** How to play each chord in the song, on guitar or keys. Follows the transposed names. */
export function ChordDiagrams({ chords }: { chords: string[] }) {
  const [instrument, setInstrument] = useState<Instrument>("guitar");
  // The diagrams take a screen of their own, so they wait to be asked for;
  // once a player opens or closes them, every song follows.
  const open = useDiagramsOpen();
  if (chords.length === 0) return null;
  const shown: Instrument = open ? instrument : "none";

  return (
    <section aria-label="Chords in this song" className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
          Chords in this song
        </h2>
        {open ? (
          <div
            role="group"
            aria-label="Show chords as"
            className="flex rounded-lg border border-zinc-300 bg-white p-0.5 print:hidden"
          >
            {INSTRUMENTS.filter((option) => option.value !== "none").map(
              (option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setInstrument(option.value)}
                  aria-pressed={instrument === option.value}
                  className={
                    instrument === option.value
                      ? "rounded-md bg-zinc-900 px-2.5 py-1 text-xs font-semibold text-zinc-50"
                      : "rounded-md px-2.5 py-1 text-xs font-medium text-zinc-600 hover:text-zinc-900"
                  }
                >
                  {option.label}
                </button>
              ),
            )}
          </div>
        ) : null}
      </div>

      {shown === "none" ? (
        <>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {chords.map((chord) => (
              <li
                key={chord}
                className="rounded-md bg-white px-2 py-0.5 font-mono text-[13px] font-semibold text-rose-700 ring-1 ring-zinc-200"
              >
                {chord}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <ul className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 print:flex-wrap">
          {chords.map((name) => {
            const chord = parseChord(name);
            const shape = chord ? guitarShape(chord) : null;
            return (
              <li
                key={name}
                className="flex shrink-0 flex-col items-center rounded-xl border border-zinc-200 bg-white px-2.5 pb-2 pt-2"
              >
                <span className="font-mono text-sm font-bold text-rose-700">
                  {name}
                </span>
                {chord && shown === "keys" ? (
                  <KeyboardDiagram chord={chord} />
                ) : chord && shape ? (
                  <GuitarDiagram chord={chord} shape={shape} />
                ) : null}
                {chord ? (
                  <span className="mt-1 font-mono text-[11px] text-zinc-500">
                    {chordNotes(chord).join(" ")}
                    {chord.exact ? "" : " *"}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      <button
        type="button"
        onClick={() => setDiagramsOpen(!open)}
        aria-expanded={open}
        className="mt-3 flex w-full items-center gap-2.5 rounded-xl border border-dashed border-zinc-300 px-3.5 py-2.5 text-left text-sm text-zinc-600 hover:border-accent hover:text-zinc-900 print:hidden"
      >
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          className="h-4 w-4 shrink-0 text-accent"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <circle cx="10" cy="10" r="7.5" />
          <path d="M10 9v4.5M10 6.4v.2" strokeLinecap="round" />
        </svg>
        <span className="flex-1">
          {open ? (
            <>
              Know these already?{" "}
              <span className="font-semibold text-zinc-900">
                Hide the chord diagrams
              </span>{" "}
              to save space.
            </>
          ) : (
            <>
              Not sure how to play one of these?{" "}
              <span className="font-semibold text-zinc-900">
                Show the chord diagrams
              </span>{" "}
              for guitar and keys.
            </>
          )}
        </span>
        <span
          aria-hidden
          className={`text-zinc-400 transition-transform ${open ? "rotate-180" : ""}`}
        >
          ▾
        </span>
      </button>
      {shown !== "none" &&
      chords.some((name) => parseChord(name)?.exact === false) ? (
        <p className="mt-1 text-xs text-zinc-500">
          * Shown as the plain chord it is built on.
        </p>
      ) : null}
    </section>
  );
}
