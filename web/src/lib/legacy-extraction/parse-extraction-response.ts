import {
  parseSongContent,
  songContentSchema,
  type SongContent,
} from "@/lib/song-content";

/** Pull JSON object from model text (raw JSON or ```json fence). */
export function parseExtractionResponseText(text: string): SongContent | null {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced?.[1] ?? trimmed).trim();

  try {
    const json: unknown = JSON.parse(candidate);
    const parsed = songContentSchema.safeParse(json);
    if (parsed.success && parsed.data.lines.length > 0) {
      return parsed.data;
    }
    if (parsed.success) {
      return null;
    }
    const wrapped = songContentSchema.safeParse({
      version: 1,
      lines: (json as { lines?: unknown }).lines,
    });
    if (wrapped.success && wrapped.data.lines.length > 0) {
      return wrapped.data;
    }
  } catch {
    return null;
  }
  return null;
}

const PLACEHOLDER_LYRIC = /^lyric\s*line$/i;

export function normalizeExtractedContent(content: SongContent): SongContent {
  return parseSongContent({
    version: 1,
    lines: content.lines
      .map((line) => ({
        lyric: line.lyric.trim(),
        // Leading spaces place the first chord over its syllable.
        chords: line.chords?.trim() ? line.chords.trimEnd() : undefined,
      }))
      .filter((line) => {
        if (PLACEHOLDER_LYRIC.test(line.lyric)) return false;
        return line.lyric.length > 0 || (line.chords?.length ?? 0) > 0;
      }),
  });
}