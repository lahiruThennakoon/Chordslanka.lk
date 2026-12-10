/** Escape `%` and `_` for SQL ILIKE patterns. */
export function escapeIlikePattern(input: string): string {
  return input.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

/** Trim and reject empty / too-short public search input. */
export function normalizeSearchQuery(raw: string): string | null {
  const trimmed = raw.replace(/[%_]/g, "").trim();
  if (trimmed.length < 2) {
    return null;
  }
  return trimmed.slice(0, 120);
}

export function toIlikeContains(pattern: string): string {
  return `%${escapeIlikePattern(pattern)}%`;
}