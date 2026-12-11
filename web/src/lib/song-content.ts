import { z } from "zod";

export const songLineSchema = z.object({
  lyric: z.string(),
  chords: z.string().optional(),
});

export const songContentSchema = z.object({
  version: z.literal(1),
  lines: z.array(songLineSchema),
});

export type SongContent = z.infer<typeof songContentSchema>;
export type SongLine = z.infer<typeof songLineSchema>;

export const emptySongContent: SongContent = { version: 1, lines: [] };

/** Section break between INTRO, INTER and verses. Stored as plain text so it
 *  survives the OCR box and the monospace parser unchanged. */
export const DIVIDER_LINE = "---";

export function isDividerLine(lyric: string): boolean {
  return /^[-_–—]{3,}$/.test(lyric.trim());
}

/** The parser marks chord-only rows with an em dash; it should not be shown. */
export function isChordOnlyPlaceholder(lyric: string): boolean {
  return lyric.trim() === "—";
}

export function parseSongContent(value: unknown): SongContent {
  const parsed = songContentSchema.safeParse(value);
  if (parsed.success) {
    return parsed.data;
  }
  return emptySongContent;
}