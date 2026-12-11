export function buildMonospaceTranscriptionPrompt(options: {
  title: string;
  artist: string;
  pageHint?: string;
}): string {
  const pageNote = options.pageHint ? `\n${options.pageHint}\n` : "";

  return `Transcribe this Sri Lankan guitar chord sheet image into PLAIN TEXT ONLY.
${pageNote}
Song: ${options.title} — ${options.artist} (do not add a title block unless it is printed on the sheet)

Requirements:
- Output ONLY the sheet content: section labels, bar lines, chord lines, and Sinhala lyric lines.
- Preserve row order top-to-bottom and horizontal spacing on chord lines (monospace).
- Copy every Sinhala word EXACTLY as printed. Never paraphrase or substitute words.
- If unreadable, use "?" — never invent lyrics.
- Include INTRO / INTER / bar rows with | pipes exactly as shown.
- NO JSON, NO markdown fences, NO commentary, NO English explanations.
`;
}

export function buildStructureTranscriptPrompt(transcript: string): string {
  return `Convert this monospace chord sheet transcript into JSON for chordslanka.lk.

Transcript:
---
${transcript}
---

Return ONLY JSON:
{
  "version": 1,
  "lines": [
    { "chords": "      Cm             F", "lyric": "බඹරෙකු ආවයි නිරිත දිගේයා" },
    { "lyric": "INTRO" },
    { "chords": "|Cm | - | F | G/Cm |", "lyric": "—" }
  ]
}

Rules:
- Do not change any Sinhala wording from the transcript — copy lyrics verbatim from transcript lines only.
- Pair each chord line with the lyric line immediately below it in the transcript.
- Bar/instrumental rows: lyric "—".
- Section headers: lyric only, no chords.
`;
}

export function buildExtractionPrompt(options: {
  title: string;
  artist: string;
  pageHint?: string;
}): string {
  const pageNote = options.pageHint ? `\n${options.pageHint}\n` : "";

  return `You transcribe Sri Lankan guitar chord sheet images (Sinhala lyrics + English chord symbols) into JSON for chordslanka.lk.
${pageNote}
Song title (metadata only, do not invent if not on image): ${options.title}
Artist (metadata only): ${options.artist}

Return ONLY one JSON object (no markdown):
{
  "version": 1,
  "lines": [
    { "chords": "      Cm             F", "lyric": "බඹරෙකු ආවයි නිරිත දිගේයා" },
    { "lyric": "INTRO" },
    { "chords": "|Cm | - | F | G/Cm |", "lyric": "—" }
  ]
}

Accuracy rules (most important):
1. Copy every Sinhala word EXACTLY as printed in the image. Do not paraphrase, summarize, or substitute similar-sounding lyrics.
2. If a word is unreadable, write "?" for that syllable — never guess or invent lyrics.
3. One visual row on the sheet = one entry in "lines" (chord row + lyric row beneath it = ONE object with both fields).
4. In "chords", preserve chord names and spacing: Bb, Cm, G/Cm, Eb, F, G, C, +, -, |, //. Use spaces so chords align above the lyric syllables like the printed sheet.
5. Section labels exactly as printed (e.g. INTRO, INTER 1 & 2): use { "lyric": "INTRO" } only, unless a chord row is on the same row.
6. Instrumental / bar-only rows (pipes and chord names, no lyrics): { "chords": "|Cm | - | F | G/Cm |", "lyric": "—" }.
7. Include every section from top to bottom of the image. Do not skip the intro or interlude blocks.
8. Never output placeholder English like "Lyric line" or filler chords like "Am G C" unless they appear on the sheet.
9. Lyric lines must contain Sinhala text when the sheet shows Sinhala — do not leave "lyric" empty when lyrics are visible beneath the chords.
`;
}