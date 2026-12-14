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
const DEFAULT_SPEED = 2;
const MAX_SPEED = 10;
/** A player's favourite shapes are used up to this fret; higher, the easiest capo is. */
const MAX_PERSONAL_FRET = 5;

/** Pixels per second at each speed step: slow enough for a ballad at 1. */
function scrollRate(speed: number): number {
  return 6 + speed * 7;
}

/** A set of joined controls in the toolbar. */
const groupClass =
  "flex items-stretch divide-x divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50";
/** One square control inside a group. */
const segmentClass =
  "flex h-10 w-10 items-center justify-center font-semibold text-zinc-700 transition-colors enabled:hover:bg-accent/15 enabled:hover:text-zinc-900 enabled:active:bg-accent/25 disabled:text-zinc-300";

/** Toolbar icons share one size and line weight so the row reads as a set. */
function ToolIcon({ children, size = 18 }: { children: React.ReactNode; size?: number }) {
  return (
    <svg
      viewBox="0 0 20 20"
      width={size}
      height={size}
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}
const MinusIcon = () => (
  <ToolIcon>
    <path d="M4.5 10h11" />
  </ToolIcon>
);
const PlusIcon = () => (
  <ToolIcon>
    <path d="M4.5 10h11M10 4.5v11" />
  </ToolIcon>
);
/** A letter with a small minus or plus beside it: smaller and larger text. */
const TextSizeIcon = ({ larger }: { larger: boolean }) => (
  <ToolIcon size={20}>
    <path d="M2.5 15.5 7 4.5l4.5 11M4 12h6" />
    <path d={larger ? "M13.5 7.5h5M16 5v5" : "M13.5 7.5h5"} />
  </ToolIcon>
);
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
  const computedEasyFret = useMemo(() => {
    const sounding = writtenCapo + semitones;
    const rows = lines.map((line) =>
      line.chords ? transposeChordRow(line.chords, sounding) : "",
    );
    return easyCapoFret(listChords(rows));
  }, [lines, writtenCapo, semitones]);
  // A player who has said which shapes they find easy gets those instead,
  // wherever they come out as open chords within reach: someone who likes Dm
  // shapes has no use for the F shapes a major song would get, and nobody
  // wants their favourite shapes at the eighth fret.
  const familyFret =
    savedFamily === null
      ? null
      : fretForShapeFamily(capoView(originalKey, writtenCapo, semitones, 0).soundingKey, savedFamily);
  const easyFret =
    familyFret !== null &&
    familyFret <= MAX_PERSONAL_FRET &&
    isOpenShapeKey(capoView(originalKey, writtenCapo, semitones, familyFret).shapeKey)
      ? familyFret
      : computedEasyFret;
  const mode: CapoMode = customFret !== null ? "custom" : savedMode;
  const capoFret = capoFretFor(mode, writtenCapo, easyFret, customFret ?? 0);
  // The shapes each fret gives, for the picker: "Fret 5 · Am shapes".
  const shapeNames = Array.from(
    { length: 12 },
    (_, fret) => capoView(originalKey, writtenCapo, semitones, fret).shapeKey.split(" ")[0] ?? "",
  );
  const capoLabel = (fret: number) =>
    `${fret === 0 ? "no capo" : `capo ${fret}`}${shapeNames[fret] ? ` · ${shapeNames[fret]} shapes` : ""}`;
  const chooseMode = (next: CapoMode) => {
    setCustomFret(null);
    saveCapoMode(next);
  };
  // A mode that would do the same as "Original" is not offered separately.
  const modes: { mode: CapoMode; label: string; fret: number }[] = [
    { mode: "original", label: "Original", fret: writtenCapo },
    ...(easyFret !== writtenCapo ? [{ mode: "easy" as const, label: "Easy", fret: easyFret }] : []),
    ...(writtenCapo > 0 ? [{ mode: "none" as const, label: "No capo", fret: 0 }] : []),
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
    // The bar for stepping through a favourites category covers the foot of the window.
    const covered = () => document.querySelector<HTMLElement>("[data-setlist-bar]")?.offsetHeight ?? 0;
    const ended = () => sheet.getBoundingClientRect().bottom <= window.innerHeight - covered() - 16;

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
            {/* One list: the named choices first, then any other fret. */}
            <select
              id="capo-fret"
              value={activeMode ?? `fret:${capoFret}`}
              onChange={(event) => {
                const value = event.target.value;
                if (value.startsWith("fret:")) setCustomFret(Number(value.slice(5)));
                else chooseMode(value as CapoMode);
              }}
              className="h-9 max-w-full cursor-pointer rounded-lg border border-zinc-300 bg-zinc-50 pl-2.5 pr-1.5 font-semibold text-zinc-900 shadow-sm outline-none transition-colors hover:border-accent hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-rose-600"
            >
              {modes.map((option) => (
                <option key={option.mode} value={option.mode} className="bg-white text-zinc-900">
                  {option.mode === "none"
                    ? `No capo${shapeNames[0] ? ` · ${shapeNames[0]} shapes` : ""}`
                    : `${option.label} · ${capoLabel(option.fret)}`}
                </option>
              ))}
              <optgroup label="Other frets" className="bg-white text-zinc-900">
                {capoFrets(writtenCapo, capoFret)
                  .filter(
                    (fret) =>
                      (mode === "custom" && fret === capoFret) ||
                      !modes.some((option) => option.fret === fret),
                  )
                  .map((fret) => (
                    <option key={fret} value={`fret:${fret}`} className="bg-white text-zinc-900">
                      {capoLabel(fret)}
                    </option>
                  ))}
              </optgroup>
            </select>
            {customFamily !== null ? (
              <button
                type="button"
                onClick={() => {
                  saveShapeFamily(customFamily);
                  setCustomFret(null);
                }}
                title="Easy will then open every song in these shapes, on whichever fret its key needs"
                className="rounded-md border border-zinc-300 px-2.5 py-1 text-[13px] font-semibold text-zinc-800 hover:border-accent hover:bg-zinc-100"
              >
                Make {shapeNames[capoFret]} shapes my Easy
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
        className="sticky top-2 z-10 mt-6 flex flex-wrap items-center gap-x-2.5 gap-y-2 rounded-2xl border border-zinc-200 bg-white/95 p-2 shadow-md shadow-zinc-900/5 backdrop-blur print:hidden"
      >
        <div role="group" aria-label="Transpose" className={groupClass}>
          <button
            type="button"
            onClick={() => shift(-1)}
            aria-label="Transpose down a semitone"
            title="Transpose down"
            className={segmentClass}
          >
            <MinusIcon />
          </button>
          <button
            type="button"
            onClick={() => setSemitones(0)}
            disabled={semitones === 0}
            aria-label={semitones === 0 ? "Key, as written" : "Back to the original key"}
            title={semitones === 0 ? "Transpose with − and +" : "Back to the original key"}
            className="flex h-10 min-w-[4.5rem] flex-col items-center justify-center px-2 leading-none enabled:hover:bg-zinc-100"
          >
            <span className="font-mono text-sm font-bold text-rose-700">
              {keyLabel.split(" ")[0]}
            </span>
            <span className="mt-1 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              {semitones === 0
                ? "Key"
                : `${semitones > 0 ? "+" : "−"}${Math.abs(semitones)} · reset`}
            </span>
          </button>
          <button
            type="button"
            onClick={() => shift(1)}
            aria-label="Transpose up a semitone"
            title="Transpose up"
            className={segmentClass}
          >
            <PlusIcon />
          </button>
        </div>

        <div role="group" aria-label="Text size" className={groupClass}>
          <button
            type="button"
            onClick={() => setFontPx((px) => Math.max(MIN_FONT_PX, px - 1))}
            disabled={fontPx <= MIN_FONT_PX}
            aria-label="Smaller text"
            title="Smaller text"
            className={segmentClass}
          >
            <TextSizeIcon larger={false} />
          </button>
          <button
            type="button"
            onClick={() => setFontPx(DEFAULT_FONT_PX)}
            disabled={fontPx === DEFAULT_FONT_PX}
            aria-label="Reset text size"
            title="Reset text size"
            className="flex h-10 min-w-11 flex-col items-center justify-center px-1.5 leading-none enabled:hover:bg-zinc-100"
          >
            <span className="text-sm font-bold tabular-nums text-zinc-900">{fontPx}</span>
            <span className="mt-1 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              Text
            </span>
          </button>
          <button
            type="button"
            onClick={() => setFontPx((px) => Math.min(MAX_FONT_PX, px + 1))}
            disabled={fontPx >= MAX_FONT_PX}
            aria-label="Larger text"
            title="Larger text"
            className={segmentClass}
          >
            <TextSizeIcon larger />
          </button>
        </div>

        {/* Printing and columns are for a desk; a phone gets the room back. */}
        <div role="group" aria-label="Layout" className={`${groupClass} max-sm:hidden`}>
          <button
            type="button"
            onClick={() => setColumns((value) => !value)}
            aria-pressed={columns}
            aria-label="Two columns"
            title="Two columns"
            className={`${segmentClass} hidden lg:flex ${
              columns ? "!bg-accent !text-onaccent hover:!bg-accent-strong" : ""
            }`}
          >
            <ToolIcon>
              <rect x="2.5" y="3.5" width="15" height="13" rx="2.5" />
              <path d="M10 3.5v13M5.5 7.5h1.5M5.5 10.5h1.5M13 7.5h1.5M13 10.5h1.5" />
            </ToolIcon>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Print"
            title="Print"
            className={segmentClass}
          >
            <ToolIcon>
              <path d="M6 7V3h8v4M6 14H4.5A1.5 1.5 0 0 1 3 12.5v-4A1.5 1.5 0 0 1 4.5 7h11A1.5 1.5 0 0 1 17 8.5v4a1.5 1.5 0 0 1-1.5 1.5H14" />
              <path d="M6 11.5h8V17H6zM13.800 9.800h.01" />
            </ToolIcon>
          </button>
        </div>

        <div
          role="group"
          aria-label="Auto-scroll"
          className={`${groupClass} ml-auto max-sm:w-full ${scrolling ? "border-accent" : ""}`}
        >
          <button
            type="button"
            onClick={() => setScrolling((value) => !value)}
            aria-pressed={scrolling}
            className="flex h-10 items-center justify-center gap-2 bg-accent px-4 text-sm font-semibold text-onaccent hover:bg-accent-strong max-sm:flex-1"
          >
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden fill="currentColor">
              {scrolling ? (
                <path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z" />
              ) : (
                <path d="M4 2.2v11.6a.5.5 0 0 0 .77.42l9-5.8a.5.5 0 0 0 0-.84l-9-5.8A.5.5 0 0 0 4 2.2Z" />
              )}
            </svg>
            {scrolling ? "Pause" : "Auto-scroll"}
          </button>
          <button
            type="button"
            onClick={() => setSpeed((value) => Math.max(1, value - 1))}
            disabled={speed <= 1}
            aria-label="Scroll slower"
            title="Slower"
            className={segmentClass}
          >
            <MinusIcon />
          </button>
          <span className="flex h-10 min-w-11 flex-col items-center justify-center px-1.5 leading-none">
            <span className="text-sm font-bold tabular-nums text-zinc-900">{speed}</span>
            <span className="mt-1 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              Speed
            </span>
          </span>
          <button
            type="button"
            onClick={() => setSpeed((value) => Math.min(MAX_SPEED, value + 1))}
            disabled={speed >= MAX_SPEED}
            aria-label="Scroll faster"
            title="Faster"
            className={segmentClass}
          >
            <PlusIcon />
          </button>
        </div>
      </div>

      <article
        ref={sheetRef}
        // The sheet is the page's main thing: a gold top edge, a labelled
        // header and a deeper shadow set it apart from the tools around it.
        className={`mt-5 overflow-hidden rounded-2xl border border-zinc-300 border-t-4 border-t-accent bg-white shadow-lg shadow-zinc-900/10 print:static print:mt-6 print:w-auto print:translate-x-0 print:overflow-visible print:border-0 print:shadow-none ${
          // Two columns need more room than the reading width gives.
          columns
            ? "lg:relative lg:left-1/2 lg:w-[min(76rem,calc(100vw-3rem))] lg:-translate-x-1/2"
            : ""
        }`}
      >
        <header className="flex items-center justify-between gap-3 border-b border-zinc-200 bg-zinc-50 px-4 py-2.5 sm:px-8 print:hidden">
          <h2 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-600">
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-accent">
              <path d="M6 12.5V3.5l7-1.5v9" />
              <circle cx="4" cy="12.5" r="2" />
              <circle cx="11" cy="11" r="2" />
            </svg>
            Chords &amp; lyrics
          </h2>
          <p className="flex items-center gap-1.5 text-xs text-zinc-500">
            <span className="font-mono font-semibold text-rose-700">Am</span> chord
            <span aria-hidden className="mx-0.5 text-zinc-300">·</span>
            <span className="font-lyric text-zinc-900">words</span>
          </p>
        </header>
        <div className="p-4 sm:p-8 print:p-0">
          <ChordSheet lines={shown} size="reading" fontSizePx={fontPx} columns={columns} />
        </div>
      </article>
    </>
  );
}
