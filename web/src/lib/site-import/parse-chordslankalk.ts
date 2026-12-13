import { DIVIDER_LINE, type SongLine } from "@/lib/song-content";

export type ImportedSong = {
  /** The old site's song_id, so a re-run updates instead of duplicating. */
  sourceId: string;
  title: string;
  artist: string | null;
  contributorName: string | null;
  keySignature: string | null;
  beat: string | null;
  capo: number | null;
  lines: SongLine[];
};

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

export function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, body: string) => {
    if (body.startsWith("#")) {
      const code = body[1]?.toLowerCase() === "x"
        ? Number.parseInt(body.slice(2), 16)
        : Number.parseInt(body.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return ENTITIES[body.toLowerCase()] ?? match;
  });
}

function text(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();
}

function first(html: string, pattern: RegExp): string | null {
  const match = pattern.exec(html);
  return match?.[1] !== undefined ? decodeEntities(match[1]).trim() : null;
}

/**
 * Rebuild the monospace chord row. Each chord carries the column it belongs
 * over, so the row needs no measuring: write it straight to that index.
 */
export function parseChordRow(html: string): string {
  let row = "";
  for (const match of html.matchAll(/data-chord="([^"]*)"\s+data-col="(\d+)"/g)) {
    const chord = decodeEntities(match[1]!);
    const column = Number.parseInt(match[2]!, 10);
    if (column > row.length) row += " ".repeat(column - row.length);
    else if (row.length > 0) row += " ";
    row += chord;
  }
  return row;
}

/**
 * A progression drawn as bars. Written with bar lines, which is a shape
 * `splitBars` already reads, so an empty bar stays empty and a bar holding two
 * chords stays one bar.
 */
export function parseBarsRow(html: string): string {
  return html
    .split('<span class="bar">')
    .slice(1)
    .map((bar) => {
      const chords = [...bar.matchAll(/data-chord="([^"]*)"/g)].map((m) =>
        decodeEntities(m[1]!),
      );
      return chords.length > 0 ? chords.join(" ") : "-";
    })
    .join(" | ");
}

const SECTION = /<section class="sheet-sec"[^>]*>([\s\S]*?)<\/section>/g;
const ROW =
  /<div class="sheet-line sheet-chords"[^>]*>([\s\S]*?)<\/div>|<div class="sheet-bars"[^>]*>([\s\S]*?)<\/div>|<div class="sheet-line">([\s\S]*?)<\/div>|<div class="(sheet-gap)"[^>]*>/g;

/** A line with no chords above it keeps its own spacing: "(Strum)  Dm  -  -  -". */
function spacedText(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, "")).replace(/[\t\r\n]+/g, " ").trimEnd();
}

/** The parser marks chord-only rows with an em dash; mirror that here. */
const CHORD_ONLY = "—";

function parseSheet(html: string): SongLine[] {
  const lines: SongLine[] = [];

  for (const section of html.matchAll(SECTION)) {
    const body = section[1]!;
    if (lines.length > 0) lines.push({ lyric: DIVIDER_LINE });

    const label = first(body, /<p class="sheet-label">([\s\S]*?)<\/p>/);
    if (label) lines.push({ lyric: label });

    let pending: string | null = null;
    for (const row of body.matchAll(ROW)) {
      const [, chordRow, barsRow, plainRow, gap] = row;

      // The space between two stanzas, or two groups of bars, is part of the sheet.
      if (gap !== undefined) {
        if (pending !== null) {
          lines.push({ chords: pending, lyric: CHORD_ONLY });
          pending = null;
        }
        if (lines.length > 0 && lines[lines.length - 1]!.lyric !== "") lines.push({ lyric: "" });
        continue;
      }

      if (chordRow !== undefined) {
        if (pending !== null) lines.push({ chords: pending, lyric: CHORD_ONLY });
        pending = parseChordRow(chordRow);
        continue;
      }

      if (barsRow !== undefined) {
        if (pending !== null) {
          lines.push({ chords: pending, lyric: CHORD_ONLY });
          pending = null;
        }
        lines.push({ chords: parseBarsRow(barsRow), lyric: CHORD_ONLY });
        continue;
      }

      const lyric = text(plainRow ?? "");
      if (pending !== null) {
        lines.push({ chords: pending, lyric });
        pending = null;
      } else if (lyric) {
        lines.push({ lyric: spacedText(plainRow ?? "") });
      }
    }

    if (pending !== null) lines.push({ chords: pending, lyric: CHORD_ONLY });
    // A gap that closes a section separates nothing.
    while (lines.length > 0 && lines[lines.length - 1]!.lyric === "" && !lines[lines.length - 1]!.chords) lines.pop();
  }

  return lines;
}

/**
 * Guitar tab pages skip the structured sections for one preformatted block,
 * with the bars to the left of the lyric rather than above it. Its spacing is
 * the notation, so keep every line exactly as written.
 */
function parsePreSheet(html: string): SongLine[] {
  const match = /<pre[^>]*>([\s\S]*?)<\/pre>/.exec(html);
  if (!match) return [];
  const body = decodeEntities(match[1]!.replace(/<[^>]*>/g, "")).replace(
    /^\s*\n|\s+$/g,
    "",
  );
  if (!body.trim()) return [];
  return body.split(/\r?\n/).map((line) => ({ lyric: line.trimEnd() }));
}

export function parseChordslankalkSong(html: string): ImportedSong | null {
  const meta =
    /<div data-song data-id="(\d+)"[^>]*data-key="([^"]*)"[^>]*data-capo="(-?\d+)"/.exec(
      html,
    );
  if (!meta) return null;

  const heading = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html);
  // The heading ends with a small-type " chords" suffix that is not the title.
  const title = text(heading?.[1] ?? "").replace(/\s*chords$/i, "").trim();
  if (!title) return null;

  const capo = Number.parseInt(meta[3]!, 10);
  const key = decodeEntities(meta[2]!).trim();
  const sections = parseSheet(html);

  return {
    sourceId: meta[1]!,
    title,
    artist: first(html, />by\s*<a [^>]*>([^<]+)<\/a>/),
    contributorName: first(html, /Contributed by\s*<a[^>]*>([^<]+)<\/a>/),
    keySignature: key || null,
    beat: first(html, />Beat<\/span><strong[^>]*>([^<]*)<\/strong>/),
    capo: Number.isFinite(capo) && capo > 0 ? capo : null,
    lines: sections.length > 0 ? sections : parsePreSheet(html),
  };
}
