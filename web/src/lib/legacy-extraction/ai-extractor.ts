import type { SongContent } from "@/lib/song-content";
import {
  isPdfMime,
  rasterizePdfToPngPages,
} from "@/lib/legacy-extraction/pdf-to-png";
import {
  buildStubExtractionPreview,
  type LegacyFileContext,
} from "./stub-extractor";
import {
  normalizeExtractedContent,
  parseExtractionResponseText,
} from "./parse-extraction-response";

const VISION_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
]);

export function getOpenAiApiKey(): string | undefined {
  return process.env.OPENAI_API_KEY?.trim() || undefined;
}

export function getOpenAiExtractionModel(): string {
  return (
    process.env.OPENAI_EXTRACTION_MODEL?.trim() || "gpt-4o-mini"
  );
}

export function isLegacyVisionMime(mimeType: string | null): boolean {
  if (!mimeType) return false;
  const lower = mimeType.toLowerCase();
  return VISION_MIMES.has(lower) || isPdfMime(lower);
}

const EXTRACTION_PROMPT = `You transcribe Sinhala/English guitar chord sheets from images for chordslanka.lk.

Return ONLY valid JSON (no markdown prose) in this shape:
{
  "version": 1,
  "lines": [
    { "chords": "Am G C", "lyric": "lyric text for that line" },
    { "lyric": "line with no chords above" }
  ]
}

Rules:
- Preserve chord names and lyric text as accurately as possible.
- Put chord lines in "chords" and lyric lines in "lyric". Pair them when the sheet shows chords above lyrics.
- If unreadable, still return best-effort lines; do not refuse.
- Song title: {{title}}
- Artist: {{artist}}
`;

export type ExtractLegacyResult =
  | { mode: "openai"; content: SongContent }
  | { mode: "stub"; content: SongContent; reason: string };

export async function extractLegacyContent(
  fileBuffer: Buffer,
  mimeType: string | null,
  context: LegacyFileContext,
): Promise<ExtractLegacyResult> {
  const apiKey = getOpenAiApiKey();
  if (!apiKey) {
    return {
      mode: "stub",
      reason: "OPENAI_API_KEY not set",
      content: buildStubExtractionPreview(context),
    };
  }

  const normalizedMime = mimeType?.toLowerCase() ?? "";
  const isImage = VISION_MIMES.has(normalizedMime);
  const isPdf = isPdfMime(normalizedMime);

  if (!isImage && !isPdf) {
    return {
      mode: "stub",
      reason: `MIME ${mimeType ?? "unknown"} not supported for extraction`,
      content: buildStubExtractionPreview(context),
    };
  }

  try {
    const content = isPdf
      ? await extractPdfWithOpenAi(apiKey, fileBuffer, context)
      : await extractWithOpenAi(apiKey, fileBuffer, normalizedMime, context);
    return { mode: "openai", content };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "OpenAI extraction failed";
    throw new Error(message);
  }
}

function mergeExtractedContents(parts: SongContent[]): SongContent {
  const lines = parts.flatMap((part) => part.lines);
  return { version: 1, lines };
}

async function extractPdfWithOpenAi(
  apiKey: string,
  pdfBuffer: Buffer,
  context: LegacyFileContext,
): Promise<SongContent> {
  const pages = await rasterizePdfToPngPages(pdfBuffer);
  const parts: SongContent[] = [];
  for (let index = 0; index < pages.length; index++) {
    const pageContext: LegacyFileContext = {
      ...context,
      originalFilename: context.originalFilename
        ? `${context.originalFilename} (page ${index + 1})`
        : `page ${index + 1}`,
    };
    const pagePromptSuffix =
      pages.length > 1
        ? `\nThis image is page ${index + 1} of ${pages.length} of the chord sheet.`
        : "";
    parts.push(
      await extractWithOpenAi(
        apiKey,
        pages[index]!,
        "image/png",
        pageContext,
        pagePromptSuffix,
      ),
    );
  }
  const merged = mergeExtractedContents(parts);
  if (merged.lines.length === 0) {
    throw new Error("Model returned no lyric/chord lines from PDF");
  }
  return merged;
}

async function extractWithOpenAi(
  apiKey: string,
  fileBuffer: Buffer,
  mimeType: string,
  context: LegacyFileContext,
  promptSuffix = "",
): Promise<SongContent> {
  const prompt =
    EXTRACTION_PROMPT.replace("{{title}}", context.title).replace(
      "{{artist}}",
      context.artistName,
    ) + promptSuffix;
  const dataUrl = `data:${mimeType};base64,${fileBuffer.toString("base64")}`;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: getOpenAiExtractionModel(),
      temperature: 0.2,
      max_tokens: 4096,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: dataUrl, detail: "high" } },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(
      `OpenAI HTTP ${response.status}${body ? `: ${body.slice(0, 200)}` : ""}`,
    );
  }

  const payload = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = payload.choices?.[0]?.message?.content;
  if (!text?.trim()) {
    throw new Error("OpenAI returned empty content");
  }

  const parsed = parseExtractionResponseText(text);
  if (!parsed) {
    throw new Error("Could not parse song JSON from model output");
  }

  const normalized = normalizeExtractedContent(parsed);
  if (normalized.lines.length === 0) {
    throw new Error("Model returned no lyric/chord lines");
  }

  return normalized;
}