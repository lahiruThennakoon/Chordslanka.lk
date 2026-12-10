import type { SongContent } from "@/lib/song-content";

export type LegacyFileContext = {
  title: string;
  artistName: string;
  originalFilename: string | null;
  mimeType: string | null;
};

/** Placeholder until vision/LLM extraction is wired (OPENAI_API_KEY). */
export function buildStubExtractionPreview(
  file: LegacyFileContext,
): SongContent {
  const name = file.originalFilename ?? "upload";
  return {
    version: 1,
    lines: [
      {
        chords: "",
        lyric: `[Legacy stub] Review "${file.title}" by ${file.artistName}. Source file: ${name}.`,
      },
      {
        chords: "Am  G  C",
        lyric: "Replace this line with extracted lyrics after enabling AI extraction.",
      },
    ],
  };
}