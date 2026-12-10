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

export function parseSongContent(value: unknown): SongContent {
  const parsed = songContentSchema.safeParse(value);
  if (parsed.success) {
    return parsed.data;
  }
  return emptySongContent;
}