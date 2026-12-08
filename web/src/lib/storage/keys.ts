export function submissionFileKey(
  submissionId: string,
  filename: string,
): string {
  const safe = filename.replace(/[/\\]/g, "_");
  return `submissions/${submissionId}/${safe}`;
}