import { alignChordsToLyric, toWrapChunks } from "@/lib/chord-alignment";
import { toBarLines } from "@/lib/bar-rows";
import { stripBarMarker } from "@/lib/chord-token";
import { isSectionHeaderLine } from "@/lib/legacy-extraction/parse-monospace-chord-sheet";
import {
  isChordOnlyPlaceholder,
  isDividerLine,
  type SongLine,
} from "@/lib/song-content";

type Block =
  | { kind: "divider" }
  | { kind: "gap" }
  | { kind: "section"; label: string }
  | { kind: "bars"; rows: string[] }
  | { kind: "lyric"; chords: string; lyric: string };

/** Group the flat line list into the things a player sees on the page. */
function toBlocks(lines: SongLine[]): Block[] {
  const blocks: Block[] = [];
  for (const line of lines) {
    const chords = line.chords ?? "";
    const hasChords = chords.trim().length > 0;
    const lyric = isChordOnlyPlaceholder(line.lyric) ? "" : line.lyric;

    if (isDividerLine(line.lyric) && !hasChords) {
      blocks.push({ kind: "divider" });
    } else if (!lyric.trim()) {
      if (!hasChords) {
        // A blank line parts two stanzas, or two groups of bars.
        if (blocks[blocks.length - 1]?.kind !== "gap") blocks.push({ kind: "gap" });
        continue;
      }
      // Consecutive bar rows belong to one progression.
      const last = blocks[blocks.length - 1];
      if (last?.kind === "bars") last.rows.push(chords);
      else blocks.push({ kind: "bars", rows: [chords] });
    } else if (!hasChords && isSectionHeaderLine(lyric)) {
      blocks.push({ kind: "section", label: lyric.trim() });
    } else {
      blocks.push({ kind: "lyric", chords: hasChords ? chords : "", lyric });
    }
  }
  return blocks;
}

const chordClass = "font-mono font-semibold text-rose-700";

/**
 * Renders a chord sheet the one way it reads correctly: each chord anchored to
 * the lyric text beneath it, never relying on a shared character grid that
 * Sinhala has no monospaced font for.
 */
export function ChordSheet({
  lines,
  className,
  size = "compact",
  fontSizePx,
  columns = false,
}: {
  lines: SongLine[];
  className?: string;
  /** "reading" is the public page; "compact" fits the admin preview. */
  size?: "compact" | "reading";
  /** Reader-chosen text size; overrides the size preset. */
  fontSizePx?: number;
  /** Flow the sheet into two columns on wide screens. */
  columns?: boolean;
}) {
  const blocks = toBlocks(lines)
    .filter(
      (block, i, all) =>
        block.kind !== "divider" ||
        (all[i - 1]?.kind !== "section" && all[i + 1]?.kind !== "section"),
    )
    // A gap only shows between two blocks of content.
    .filter((block, i, all) => {
      if (block.kind !== "gap") return true;
      const before = all[i - 1]?.kind;
      const after = all[i + 1]?.kind;
      const content = (kind: string | undefined) => kind === "bars" || kind === "lyric";
      return content(before) && content(after);
    });
  const text = size === "reading" ? "text-base sm:text-lg" : "text-sm";

  return (
    <div
      style={fontSizePx ? { fontSize: `${fontSizePx}px` } : undefined}
      className={`overflow-x-auto font-lyric leading-relaxed ${text} ${
        columns
          ? "lg:columns-2 lg:gap-14 lg:[column-rule:1px_solid_#e4e4e7] print:columns-2 print:gap-10"
          : ""
      } ${className ?? ""}`}
    >
      {blocks.map((block, i) => {
        const first = i === 0;

        if (block.kind === "divider") {
          return <hr key={i} className="my-6 border-zinc-200" />;
        }

        if (block.kind === "gap") {
          return <div key={i} aria-hidden className="h-[0.9em]" />;
        }

        if (block.kind === "section") {
          return (
            <h3
              key={i}
              className={`flex break-after-avoid items-center gap-3 font-sans text-[0.7em] font-semibold uppercase tracking-[0.14em] text-zinc-500 ${
                first ? "" : "mt-8"
              } mb-3`}
            >
              <span>{block.label}</span>
              <span aria-hidden className="h-px flex-1 bg-zinc-200" />
            </h3>
          );
        }

        if (block.kind === "bars") {
          const barLines = toBarLines(block.rows);
          if (barLines) {
            const barsAcross = Math.max(...barLines.map((bars) => bars.length));
            // A bar is as wide as the longest one needs, not a share of the page.
            const longest = Math.max(...barLines.flat().map((bar) => bar.length));
            const barChars = Math.max(5, longest + 3);
            const barWidth = `${barChars}ch`;
            return (
              <div
                key={i}
                // One line of bars per row, in the order they are played. Mono
                // here so "ch" means the same as in the bars themselves.
                className={`flex flex-col break-inside-avoid gap-y-1 font-mono text-[0.95em] ${
                  first ? "" : "mt-2"
                }`}
              >
                {barLines.map((bars, j) => (
                  <div
                    key={j}
                    // One width for every line of the block, so bars line up.
                    style={{ gridTemplateColumns: `repeat(${barsAcross}, minmax(0, ${barWidth}))` }}
                    className="grid w-fit max-w-full border-x-2 border-zinc-800"
                  >
                    {Array.from({ length: barsAcross }, (_, k) => {
                      const bar = bars[k];
                      const rest = bar !== undefined && /^[-–—.%]*$/.test(bar);
                      return (
                        <span
                          key={k}
                          className={`min-w-0 truncate px-2 py-0.5 font-mono ${
                            k > 0 && bar !== undefined ? "border-l border-zinc-200" : ""
                          } ${rest ? "text-zinc-400" : "font-semibold text-rose-700"}`}
                        >
                          {bar === undefined ? " " : bar || "-"}
                        </span>
                      );
                    })}
                  </div>
                ))}
              </div>
            );
          }

          // Not a bar progression, so the stored column spacing positions these.
          return (
            <div key={i} className={`w-max min-w-full break-inside-avoid ${first ? "" : "mt-3"}`}>
              {block.rows.map((row, j) => (
                <p key={j} className={`whitespace-pre text-[0.95em] ${chordClass}`}>
                  {stripBarMarker(row)}
                </p>
              ))}
            </div>
          );
        }

        if (!block.chords) {
          return (
            <p key={i} className={`break-inside-avoid whitespace-pre-wrap text-zinc-900 ${first ? "" : "mt-3"}`}>
              {block.lyric}
            </p>
          );
        }

        return (
          // On a narrow screen the line wraps between words, and every chord
          // goes down with the word it is played on.
          // Pieces sit on the lyric's line, so a wrapped row with no chords on it
          // takes no more height than its words.
          <div key={i} className={`flex flex-wrap items-end break-inside-avoid ${first ? "" : "mt-3"}`}>
            {toWrapChunks(alignChordsToLyric(block.chords, block.lyric)).map((segment, j) => (
              <span key={j} className="flex flex-col">
                {segment.chord ? (
                  <span className={`whitespace-pre pr-3 text-[0.95em] leading-snug ${chordClass}`}>
                    {segment.chord}
                  </span>
                ) : null}
                {/* A chord at the end of a line has no words under it; the space keeps it up on the chord row. */}
                <span className="whitespace-pre text-zinc-900">{segment.text || " "}</span>
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}
