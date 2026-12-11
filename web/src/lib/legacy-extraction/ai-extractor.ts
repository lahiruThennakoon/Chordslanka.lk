import type { SongContent } from "@/lib/song-content";
import {
  isPdfMime,
  rasterizePdfToPngPages,
} from "@/lib/legacy-extraction/pdf-to-png";
import {
  buildExtractionPrompt,
  buildMonospaceTranscriptionPrompt,
  buildStructureTranscriptPrompt,
} from "./extraction-prompt";
import { getExtractionStrategy } from "./extraction-strategy";
import { optimizeImageBufferForVision } from "./optimize-vision-image";
import {
  parseMonospaceChordSheet,
  pickBestStructuredContent,
  scoreTranscriptParse,
} from "./parse-monospace-chord-sheet";
import { snapLyricsToTranscript } from "./snap-lyrics-to-transcript";
import {
  normalizeExtractedContent,
  parseExtractionResponseText,
} from "./parse-extraction-response";
import {
  buildStubExtractionPreview,
  type LegacyFileContext,
} from "./stub-extractor";

const VISION_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
]);

const MIN_ACCEPTABLE_PARSE_SCORE = 0.45;

export function getOpenAiApiKey(): string | undefined {
  return process.env.OPENAI_API_KEY?.trim() || undefined;
}

export function getOpenAiExtractionModel(): string {
  return process.env.OPENAI_EXTRACTION_MODEL?.trim() || "gpt-4o";
}

export function isLegacyVisionMime(mimeType: string | null): boolean {
  if (!mimeType) return false;
  const lower = mimeType.toLowerCase();
  return VISION_MIMES.has(lower) || isPdfMime(lower);
}

export type ExtractLegacyResult =
  | { mode: "openai"; content: SongContent; transcript: string | null }
  | { mode: "stub"; content: SongContent; reason: string; transcript: null };

type ExtractionOutput = { content: SongContent; transcript: string | null };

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
      transcript: null,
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
      transcript: null,
    };
  }

  try {
    const output = isPdf
      ? await extractPdfWithOpenAi(apiKey, fileBuffer, context)
      : await extractWithOpenAi(apiKey, fileBuffer, normalizedMime, context);
    return { mode: "openai", content: output.content, transcript: output.transcript };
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
): Promise<ExtractionOutput> {
  const pages = await rasterizePdfToPngPages(pdfBuffer);
  const parts: SongContent[] = [];
  const transcripts: string[] = [];
  for (let index = 0; index < pages.length; index++) {
    const pageContext: LegacyFileContext = {
      ...context,
      originalFilename: context.originalFilename
        ? `${context.originalFilename} (page ${index + 1})`
        : `page ${index + 1}`,
    };
    const pageHint =
      pages.length > 1
        ? `This image is page ${index + 1} of ${pages.length} of the chord sheet.`
        : undefined;
    const pageOutput = await extractWithOpenAi(
      apiKey,
      pages[index]!,
      "image/png",
      pageContext,
      pageHint,
    );
    parts.push(pageOutput.content);
    if (pageOutput.transcript) transcripts.push(pageOutput.transcript);
  }
  const merged = mergeExtractedContents(parts);
  if (merged.lines.length === 0) {
    throw new Error("Model returned no lyric/chord lines from PDF");
  }
  return {
    content: merged,
    transcript: transcripts.length > 0 ? transcripts.join("\n\n--- page ---\n\n") : null,
  };
}

async function extractWithOpenAi(
  apiKey: string,
  fileBuffer: Buffer,
  mimeType: string,
  context: LegacyFileContext,
  pageHint?: string,
): Promise<ExtractionOutput> {
  if (getExtractionStrategy() === "json") {
    return extractStructuredJsonFromVision(
      apiKey,
      fileBuffer,
      mimeType,
      context,
      pageHint,
    );
  }
  return extractMonospacePipeline(
    apiKey,
    fileBuffer,
    mimeType,
    context,
    pageHint,
  );
}

async function extractMonospacePipeline(
  apiKey: string,
  fileBuffer: Buffer,
  mimeType: string,
  context: LegacyFileContext,
  pageHint?: string,
): Promise<ExtractionOutput> {
  const visionImage = await optimizeImageBufferForVision(fileBuffer, mimeType);

  const transcript = await callOpenAiVision({
    apiKey,
    fileBuffer: visionImage.buffer,
    mimeType: visionImage.mimeType,
    system:
      "You transcribe printed Sinhala chord sheets to plain text exactly as seen. Never invent lyrics.",
    userPrompt: buildMonospaceTranscriptionPrompt({
      title: context.title,
      artist: context.artistName,
      pageHint,
    }),
    jsonMode: false,
  });

  if (!transcript.trim()) {
    throw new Error("OpenAI returned empty transcript");
  }

  const parsed = normalizeExtractedContent(parseMonospaceChordSheet(transcript));

  const structured = await callOpenAiText({
    apiKey,
    system:
      "Structure chord sheet transcripts into JSON without changing Sinhala lyrics.",
    userPrompt: buildStructureTranscriptPrompt(transcript),
    jsonMode: true,
  });

  const fromJson = parseExtractionResponseText(structured);
  const structuredContent = fromJson
    ? normalizeExtractedContent(fromJson)
    : { version: 1 as const, lines: [] };

  const candidates = [structuredContent, parsed].filter((c) => c.lines.length > 0);
  if (candidates.length === 0) {
    throw new Error("Could not structure transcript into song lines");
  }

  const best = pickBestStructuredContent(transcript, candidates);
  const bestScore = scoreTranscriptParse(transcript, best);

  let content = best;
  if (bestScore < MIN_ACCEPTABLE_PARSE_SCORE) {
    try {
      content = (
        await extractStructuredJsonFromVision(
          apiKey,
          visionImage.buffer,
          visionImage.mimeType,
          context,
          pageHint,
        )
      ).content;
    } catch {
      content = best;
    }
  }

  const snapped = normalizeExtractedContent(
    snapLyricsToTranscript(transcript, content),
  );
  return { content: snapped, transcript };
}

async function extractStructuredJsonFromVision(
  apiKey: string,
  fileBuffer: Buffer,
  mimeType: string,
  context: LegacyFileContext,
  pageHint?: string,
): Promise<ExtractionOutput> {
  const visionImage = await optimizeImageBufferForVision(fileBuffer, mimeType);
  const text = await callOpenAiVision({
    apiKey,
    fileBuffer: visionImage.buffer,
    mimeType: visionImage.mimeType,
    system:
      "You are a precise OCR transcriber for Sinhala chord sheets. Verbatim copy only; never invent lyrics.",
    userPrompt: buildExtractionPrompt({
      title: context.title,
      artist: context.artistName,
      pageHint,
    }),
    jsonMode: true,
  });

  const parsed = parseExtractionResponseText(text);
  if (!parsed) {
    throw new Error("Could not parse song JSON from model output");
  }

  const normalized = normalizeExtractedContent(parsed);
  if (normalized.lines.length === 0) {
    throw new Error("Model returned no lyric/chord lines");
  }
  return { content: normalized, transcript: null };
}

async function callOpenAiVision(options: {
  apiKey: string;
  fileBuffer: Buffer;
  mimeType: string;
  system: string;
  userPrompt: string;
  jsonMode: boolean;
}): Promise<string> {
  const dataUrl = `data:${options.mimeType};base64,${options.fileBuffer.toString("base64")}`;
  const body: Record<string, unknown> = {
    model: getOpenAiExtractionModel(),
    temperature: 0,
    max_tokens: 8192,
    messages: [
      { role: "system", content: options.system },
      {
        role: "user",
        content: [
          { type: "text", text: options.userPrompt },
          {
            type: "image_url",
            image_url: { url: dataUrl, detail: "high" },
          },
        ],
      },
    ],
  };
  if (options.jsonMode) {
    body.response_format = { type: "json_object" };
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${options.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => "");
    throw new Error(
      `OpenAI HTTP ${response.status}${errBody ? `: ${errBody.slice(0, 200)}` : ""}`,
    );
  }

  const payload = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = payload.choices?.[0]?.message?.content;
  if (!text?.trim()) {
    throw new Error("OpenAI returned empty content");
  }
  return text;
}

async function callOpenAiText(options: {
  apiKey: string;
  system: string;
  userPrompt: string;
  jsonMode: boolean;
}): Promise<string> {
  const body: Record<string, unknown> = {
    model: getOpenAiExtractionModel(),
    temperature: 0,
    max_tokens: 8192,
    messages: [
      { role: "system", content: options.system },
      { role: "user", content: options.userPrompt },
    ],
  };
  if (options.jsonMode) {
    body.response_format = { type: "json_object" };
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${options.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => "");
    throw new Error(
      `OpenAI HTTP ${response.status}${errBody ? `: ${errBody.slice(0, 200)}` : ""}`,
    );
  }

  const payload = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = payload.choices?.[0]?.message?.content;
  if (!text?.trim()) {
    throw new Error("OpenAI returned empty content");
  }
  return text;
}