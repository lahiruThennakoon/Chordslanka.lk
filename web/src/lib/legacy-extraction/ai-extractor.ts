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
import { markStage } from "./extraction-progress";
import { getExtractionStrategy } from "./extraction-strategy";
import { optimizeImageBufferForVision } from "./optimize-vision-image";
import {
  parseMonospaceChordSheet,
  pickBestStructuredContent,
  scoreTranscriptParse,
} from "./parse-monospace-chord-sheet";
import { extractEmbeddedPdfText } from "./pdf-extract-text";
import {
  isSinhalaLyricLine,
  mergePdfTextWithOcr,
} from "./merge-pdf-text-with-ocr";
import { pickPdfTranscript } from "./pick-pdf-transcript";
import { getOcrEngineMode, transcribeChordSheetImage } from "./ocr-engine";
import {
  resolvePdfRasterOcrMode,
  transcribePdfRasterPage,
} from "./transcribe-pdf-page";
import { sanitizeOcrTranscript } from "./sanitize-ocr-text";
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
  | {
      mode: "openai";
      content: SongContent;
      transcript: string | null;
      ocrMeta: string | null;
    }
  | { mode: "stub"; content: SongContent; reason: string; transcript: null; ocrMeta: null };

type ExtractionOutput = {
  content: SongContent;
  transcript: string | null;
  ocrMeta: string | null;
};

function canRunMonospaceWithoutOpenAi(): boolean {
  if (getExtractionStrategy() !== "monospace") return false;
  const ocr = getOcrEngineMode();
  return ocr === "tesseract" || ocr === "auto";
}

export async function extractLegacyContent(
  fileBuffer: Buffer,
  mimeType: string | null,
  context: LegacyFileContext,
): Promise<ExtractLegacyResult> {
  const apiKey = getOpenAiApiKey();
  if (!apiKey && !canRunMonospaceWithoutOpenAi()) {
    return {
      mode: "stub",
      reason: "OPENAI_API_KEY not set (set EXTRACTION_OCR_ENGINE=tesseract for local OCR only)",
      content: buildStubExtractionPreview(context),
      transcript: null,
      ocrMeta: null,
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
      ocrMeta: null,
    };
  }

  try {
    const output = isPdf
      ? await extractPdfWithOpenAi(apiKey, fileBuffer, context)
      : await extractWithOpenAi(apiKey, fileBuffer, normalizedMime, context);
    return {
      mode: "openai",
      content: output.content,
      transcript: output.transcript,
      ocrMeta: output.ocrMeta,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "OpenAI extraction failed";
    throw new Error(message);
  }
}

async function outputFromTranscript(
  apiKey: string | undefined,
  rawTranscript: string,
  ocrMeta: string,
  context: LegacyFileContext,
  pageHint?: string,
): Promise<ExtractionOutput> {
  const transcript = sanitizeOcrTranscript(rawTranscript);
  if (!transcript.trim()) {
    throw new Error("Transcript empty after sanitization");
  }

  const parsed = normalizeExtractedContent(parseMonospaceChordSheet(transcript));
  const parseScore = scoreTranscriptParse(transcript, parsed);

  if (parsed.lines.length >= 2 && parseScore >= 0.35) {
    const snapped = normalizeExtractedContent(
      snapLyricsToTranscript(transcript, parsed),
    );
    return { content: snapped, transcript, ocrMeta };
  }

  if (!apiKey) {
    if (parsed.lines.length > 0) {
      return {
        content: normalizeExtractedContent(
          snapLyricsToTranscript(transcript, parsed),
        ),
        transcript,
        ocrMeta,
      };
    }
    throw new Error("Could not parse transcript into lines");
  }

  return finishMonospaceFromTranscript(apiKey, transcript, ocrMeta, parsed, parseScore);
}

async function finishMonospaceFromTranscript(
  apiKey: string,
  transcript: string,
  ocrMeta: string,
  parsed: SongContent,
  parseScore: number,
): Promise<ExtractionOutput> {
  if (parsed.lines.length >= 3 && parseScore >= 0.45) {
    const snapped = normalizeExtractedContent(
      snapLyricsToTranscript(transcript, parsed),
    );
    return { content: snapped, transcript, ocrMeta };
  }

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
  const snapped = normalizeExtractedContent(
    snapLyricsToTranscript(transcript, best),
  );
  return { content: snapped, transcript, ocrMeta };
}

/** A text layer with lyric rows will supply the chord rows around them too. */
function hasLyricTextLayer(pageEmbedded: string | null): boolean {
  if (!pageEmbedded) return false;
  return pageEmbedded.split(/\r?\n/).some((line) => isSinhalaLyricLine(line));
}

/**
 * A scan has no text layer to take chords from. The vision model gets the
 * layout and chords right but makes up Sinhala words; Tesseract reads the
 * printed Sinhala but garbles everything else. Use each for what it reads.
 */
async function transcribeScanWithBothEngines(options: {
  apiKey: string;
  pagePng: Buffer;
  context: LegacyFileContext;
  pageHint?: string;
}): Promise<{ text: string; meta: string } | null> {
  const shared = { ...options, callOpenAiVision };
  const [layout, lyrics] = await Promise.allSettled([
    transcribePdfRasterPage({ ...shared, engine: "openai" }),
    transcribePdfRasterPage({ ...shared, engine: "tesseract", lyricsOnly: true }),
  ]);
  if (layout.status !== "fulfilled" || lyrics.status !== "fulfilled") return null;

  const layoutText = layout.value.text
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith("```"))
    .join("\n")
    .trim();
  const merged = mergePdfTextWithOcr(layoutText, lyrics.value.text, {
    ocrWordsOnly: true,
  });
  if (merged.lyricLines === 0 || merged.replacedLines * 2 < merged.lyricLines) {
    return null;
  }
  return {
    text: merged.text,
    meta: `openai-layout+tesseract-lyrics (${merged.replacedLines}/${merged.lyricLines} lines)`,
  };
}

async function extractPdfWithOpenAi(
  apiKey: string | undefined,
  pdfBuffer: Buffer,
  context: LegacyFileContext,
): Promise<ExtractionOutput> {
  markStage("reading pdf");
  const [pages, embedded] = await Promise.all([
    rasterizePdfToPngPages(pdfBuffer),
    extractEmbeddedPdfText(pdfBuffer).catch(() => null),
  ]);

  const embeddedParts =
    embedded?.split("\n\n--- page ---\n\n").map((p) => p.trim()) ?? [];

  const transcripts: string[] = [];
  const metas: string[] = [];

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

    const pageEmbedded =
      embeddedParts[index] ??
      (pages.length === 1 ? embedded?.trim() : null) ??
      null;

    const hasTextLayer = hasLyricTextLayer(pageEmbedded);

    if (!hasTextLayer && apiKey && resolvePdfRasterOcrMode() === "hybrid") {
      const hybrid = await transcribeScanWithBothEngines({
        apiKey,
        pagePng: pages[index]!,
        context: pageContext,
        pageHint,
      });
      if (hybrid) {
        transcripts.push(hybrid.text);
        metas.push(pages.length > 1 ? `page ${index + 1}: ${hybrid.meta}` : hybrid.meta);
        continue;
      }
    }

    const raster = await transcribePdfRasterPage({
      apiKey,
      pagePng: pages[index]!,
      context: pageContext,
      pageHint,
      lyricsOnly: hasTextLayer,
      callOpenAiVision: callOpenAiVision,
    });

    if (pageEmbedded && raster.text.trim()) {
      const merged = mergePdfTextWithOcr(pageEmbedded, raster.text);
      if (merged.replacedLines > 0) {
        transcripts.push(merged.text);
        metas.push(
          `${pages.length > 1 ? `page ${index + 1}: ` : ""}pdf-chords+${raster.engine}-lyrics (${merged.replacedLines}/${merged.lyricLines} lines${merged.reconciled ? ", checked against pdf text" : ""})`,
        );
        continue;
      }
    }

    const picked = pickPdfTranscript(pageEmbedded, raster);
    transcripts.push(picked.text);
    metas.push(
      pages.length > 1 ? `page ${index + 1}: ${picked.meta}` : picked.meta,
    );
  }

  markStage("parsing transcript");
  const fullTranscript = transcripts.join("\n\n--- page ---\n\n");
  const ocrMeta = `OCR: ${metas.join(" | ")}`;
  return outputFromTranscript(apiKey, fullTranscript, ocrMeta, context);
}

async function extractWithOpenAi(
  apiKey: string | undefined,
  fileBuffer: Buffer,
  mimeType: string,
  context: LegacyFileContext,
  pageHint?: string,
): Promise<ExtractionOutput> {
  if (getExtractionStrategy() === "json" && !apiKey) {
    throw new Error("OPENAI_API_KEY required for json extraction strategy");
  }
  if (getExtractionStrategy() === "json") {
    return extractStructuredJsonFromVision(
      apiKey!,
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
  apiKey: string | undefined,
  fileBuffer: Buffer,
  mimeType: string,
  context: LegacyFileContext,
  pageHint?: string,
): Promise<ExtractionOutput> {
  const visionImage = await optimizeImageBufferForVision(fileBuffer, mimeType);

  const ocr = await transcribeChordSheetImage({
    tesseractBuffer: fileBuffer,
    openAiBuffer: visionImage.buffer,
    mimeType: visionImage.mimeType,
    openAiTranscribe: async (buffer, mime) => {
      if (!apiKey) {
        throw new Error("OPENAI_API_KEY not set");
      }
      return callOpenAiVision({
        apiKey,
        fileBuffer: buffer,
        mimeType: mime,
        system:
          "You transcribe printed Sinhala chord sheets to plain text exactly as seen. Never invent lyrics.",
        userPrompt: buildMonospaceTranscriptionPrompt({
          title: context.title,
          artist: context.artistName,
          pageHint,
        }),
        jsonMode: false,
      });
    },
  });

  const transcript = sanitizeOcrTranscript(ocr.text);
  const ocrMeta = `OCR: ${ocr.engine} (${ocr.sinhalaLetters} Sinhala letters, ${transcript.length} chars)`;

  if (!transcript.trim()) {
    throw new Error("OCR returned empty transcript");
  }

  const parsed = normalizeExtractedContent(parseMonospaceChordSheet(transcript));
  const parseScore = scoreTranscriptParse(transcript, parsed);

  if (parsed.lines.length >= 3 && parseScore >= 0.45 && (ocr.engine === "tesseract" || !apiKey)) {
    const snapped = normalizeExtractedContent(
      snapLyricsToTranscript(transcript, parsed),
    );
    return { content: snapped, transcript, ocrMeta };
  }

  if (!apiKey) {
    return outputFromTranscript(apiKey, transcript, ocrMeta, context, pageHint);
  }

  const structured = await finishMonospaceFromTranscript(
    apiKey,
    transcript,
    ocrMeta,
    parsed,
    parseScore,
  );

  const bestScore = scoreTranscriptParse(transcript, structured.content);
  if (bestScore < MIN_ACCEPTABLE_PARSE_SCORE) {
    try {
      const visionFallback = await extractStructuredJsonFromVision(
        apiKey,
        visionImage.buffer,
        visionImage.mimeType,
        context,
        pageHint,
      );
      const snapped = normalizeExtractedContent(
        snapLyricsToTranscript(transcript, visionFallback.content),
      );
      return { content: snapped, transcript, ocrMeta };
    } catch {
      return structured;
    }
  }

  return structured;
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
  return { content: normalized, transcript: null, ocrMeta: null };
}

async function callOpenAiVision(options: {
  apiKey: string;
  fileBuffer: Buffer;
  mimeType: string;
  system: string;
  userPrompt: string;
  jsonMode: boolean;
}): Promise<string> {
  markStage("waiting for openai vision");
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
  markStage("waiting for openai to structure the transcript");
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