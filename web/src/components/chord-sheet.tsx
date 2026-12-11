import { alignChordsToLyric } from "@/lib/chord-alignment";
import {
  isChordOnlyPlaceholder,
  isDividerLine,
  type SongLine,
} from "@/lib/song-content";

/**
 * Renders a chord sheet the one way it reads correctly: each chord anchored to
 * the lyric text beneath it, never relying on a shared character grid that
 * Sinhala has no monospaced font for.
 */
export function ChordSheet({
  lines,
  className,
}: {
  lines: SongLine[];
  className?: string;
}) {
  return (
    <div className={`space-y-4 overflow-x-auto text-sm leading-relaxed ${className ?? ""}`}>
      {lines.map((line, i) => {
        if (isDividerLine(line.lyric) && !line.chords?.trim()) {
          return <hr key={i} className="border-zinc-300" />;
        }

        const chords = line.chords ?? "";
        const lyric = isChordOnlyPlaceholder(line.lyric) ? "" : line.lyric;

        // Chord-only rows have no lyric to anchor to, so the stored column
        // spacing is all that positions them.
        if (!lyric) {
          return chords.trim() ? (
            <p
              key={i}
              className="w-max min-w-full whitespace-pre font-mono text-emerald-800"
            >
              {chords}
            </p>
          ) : null;
        }

        if (!chords.trim()) {
          return (
            <p key={i} className="whitespace-pre-wrap">
              {lyric}
            </p>
          );
        }

        return (
          <div key={i} className="flex w-max min-w-full">
            {alignChordsToLyric(chords, lyric).map((segment, j) => (
              <span key={j} className="flex flex-col">
                <span
                  className={`whitespace-pre font-mono text-emerald-800 ${
                    segment.chord ? "pr-3" : ""
                  }`}
                >
                  {segment.chord}
                </span>
                <span className="whitespace-pre">{segment.text}</span>
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}
