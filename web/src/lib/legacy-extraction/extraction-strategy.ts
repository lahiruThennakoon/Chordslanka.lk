export type ExtractionStrategy = "monospace" | "json";

export function getExtractionStrategy(): ExtractionStrategy {
  const raw = process.env.OPENAI_EXTRACTION_STRATEGY?.trim().toLowerCase();
  if (raw === "json") return "json";
  return "monospace";
}