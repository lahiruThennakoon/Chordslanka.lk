/** Normalize OCR output and drop replacement / box glyphs from bad recognition. */
export function sanitizeOcrTranscript(text: string): string {
  return text
    .normalize("NFC")
    .replace(/\uFFFD/g, "")
    .replace(/\u25A1/g, "")
    .replace(/�/g, "")
    .replace(/\r\n/g, "\n");
}

/** Higher = better Sinhala transcript; penalize garbage glyphs. */
export function scoreTranscriptQuality(text: string): number {
  const sinhala = (text.match(/[\u0D80-\u0DFF]/g) ?? []).length;
  const bad =
    (text.match(/[\uFFFD\u25A1]/g) ?? []).length +
    (text.includes("�") ? 1 : 0) +
    (text.match(/\u0DF4/g) ?? []).length * 2 +
    (text.match(/[\uE000-\uF8FF]/g) ?? []).length * 3;
  const latinChordHints = (text.match(/\b[A-G][#b]?m?\b/g) ?? []).length;
  return sinhala * 2 + latinChordHints - bad * 15;
}