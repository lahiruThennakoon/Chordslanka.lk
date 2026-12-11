"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SongContent, SongLine } from "@/lib/song-content";
import {
  applyOcrTranscriptParseAction,
  loadSongExtractionPreviewAction,
  runSongAiExtractionAction,
} from "../actions";

export type SongExtractionPanelProps = {
  songId: string;
  submissionId: string;
  originalFilename: string | null;
  mimeType: string | null;
  jobStatus: string | null;
  jobError: string | null;
  previewLineCount: number;
  supportsVision: boolean;
  isPdf: boolean;
  ocrTranscript: string | null;
  onLoadLines: (lines: SongLine[]) => void;
};

export function SongExtractionPanel(props: SongExtractionPanelProps) {
  const router = useRouter();
  const [loading, setLoading] = useState<"run" | "load" | "parse" | null>(null);
  const [transcript, setTranscript] = useState(props.ocrTranscript ?? "");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fileHref = `/api/admin/submissions/${props.submissionId}/file`;

  async function onRunExtraction() {
    setLoading("run");
    setError(null);
    setMessage(null);
    const result = await runSongAiExtractionAction(props.songId);
    setLoading(null);
    if (!result.ok) {
      setError(
        result.error === "no_source_file"
          ? "No uploaded file linked to this song."
          : result.message ?? "Extraction failed.",
      );
      router.refresh();
      return;
    }
    const note = result.note ? ` (${result.note})` : "";
    if (result.transcript) {
      setTranscript(result.transcript);
    }
    setMessage(
      `Extraction finished: ${result.lineCount} line(s).${note} Fix OCR text below if needed, then Apply parse.`,
    );
    props.onLoadLines(result.content.lines);
    router.refresh();
  }

  async function onApplyTranscriptParse() {
    setLoading("parse");
    setError(null);
    setMessage(null);
    const result = await applyOcrTranscriptParseAction(props.songId, transcript);
    setLoading(null);
    if (!result.ok) {
      setError(
        result.error === "empty_transcript"
          ? "Paste or fix OCR text first."
          : result.error === "no_lines_parsed"
            ? "Could not parse any lines — check spacing and chord rows."
            : "Could not apply parse.",
      );
      return;
    }
    applyContent(result.content);
    setMessage(`Parsed ${result.content.lines.length} line(s) from OCR text.`);
    router.refresh();
  }

  async function onLoadPreview() {
    setLoading("load");
    setError(null);
    setMessage(null);
    const result = await loadSongExtractionPreviewAction(props.songId);
    setLoading(null);
    if (!result.ok) {
      setError(
        result.error === "no_preview"
          ? "No extraction yet. Run AI extraction first."
          : "Could not load preview.",
      );
      return;
    }
    applyContent(result.content);
    setMessage(`Loaded ${result.content.lines.length} line(s) into the editor.`);
  }

  function applyContent(content: SongContent) {
    const lines =
      content.lines.length > 0
        ? content.lines
        : [{ lyric: "", chords: "" }];
    props.onLoadLines(lines);
  }

  const statusLabel = props.jobStatus ?? "not started";

  return (
    <div className="rounded-md border border-amber-200 bg-amber-50/80 p-4 text-sm">
      <h2 className="font-semibold text-amber-950">AI extraction (source file)</h2>
      <p className="mt-1 text-amber-900/90">
        Chords are not filled in automatically when you approve from the queue.
        Extraction runs in the background — use the tools here to pull lines from
        the original upload. Staff JPG/PNG imports:{" "}
        <Link href="/admin/legacy" className="underline">
          /admin/legacy
        </Link>
        .
      </p>
      <ul className="mt-3 space-y-1 text-amber-950/90">
        <li>
          File:{" "}
          <a href={fileHref} className="underline" target="_blank" rel="noreferrer">
            {props.originalFilename ?? "View upload"}
          </a>
          {props.mimeType ? (
            <span className="text-amber-800/80"> ({props.mimeType})</span>
          ) : null}
        </li>
        <li>
          Job status: <strong>{statusLabel}</strong>
          {props.previewLineCount > 0 ? (
            <span> · {props.previewLineCount} preview line(s)</span>
          ) : null}
        </li>
        {props.jobError ? (
          <li className="text-xs text-amber-900/80">{props.jobError}</li>
        ) : null}
      </ul>
      {props.isPdf ? (
        <p className="mt-3 text-xs text-amber-900">
          <strong>PDF:</strong> We rasterize each page (up to 3 by default) and send
          PNGs to vision. Use <strong>Run AI extraction</strong>, then{" "}
          <strong>Load extracted lines</strong> and save.
        </p>
      ) : null}
      {!props.supportsVision && !props.isPdf && props.mimeType ? (
        <p className="mt-3 text-xs text-amber-900">
          This file type is not supported for vision extraction. Use JPG/PNG or
          enter chords manually.
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={loading !== null}
          onClick={() => void onRunExtraction()}
          className="rounded-md bg-amber-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800 disabled:opacity-60"
        >
          {loading === "run" ? "Extracting…" : "Run AI extraction"}
        </button>
        <button
          type="button"
          disabled={loading !== null || props.previewLineCount === 0}
          onClick={() => void onLoadPreview()}
          className="rounded-md border border-amber-800 px-3 py-1.5 text-xs font-medium text-amber-950 hover:bg-amber-100 disabled:opacity-60"
        >
          {loading === "load" ? "Loading…" : "Load extracted lines"}
        </button>
      </div>
      <div className="mt-4 space-y-2">
        <label className="block text-xs font-medium text-amber-950">
          OCR text (edit against PDF, then Apply parse)
          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            rows={10}
            spellCheck={false}
            className="mt-1 w-full font-mono text-xs leading-relaxed rounded-md border border-amber-300 bg-white p-2 text-zinc-900"
            placeholder="Run AI extraction to fill this, or paste the sheet line by line…"
          />
        </label>
        <button
          type="button"
          disabled={loading !== null || !transcript.trim()}
          onClick={() => void onApplyTranscriptParse()}
          className="rounded-md border border-amber-800 px-3 py-1.5 text-xs font-medium text-amber-950 hover:bg-amber-100 disabled:opacity-60"
        >
          {loading === "parse" ? "Parsing…" : "Apply parse from OCR text"}
        </button>
      </div>
      <p className="mt-3 text-xs text-amber-900/90">
        OpenAI often misreads Sinhala. Compare every lyric to the PDF — fix this
        OCR box, Apply parse, then Save song.
      </p>
      {message ? <p className="mt-2 text-xs text-emerald-800">{message}</p> : null}
      {error ? <p className="mt-2 text-xs text-red-700">{error}</p> : null}
    </div>
  );
}