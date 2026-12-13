export function logAdminAction(
  action: "approve" | "reject" | "close_song_request" | "close_song_feedback",
  details: Record<string, unknown>,
) {
  console.info(
    JSON.stringify({
      event: `admin.${action}`,
      at: new Date().toISOString(),
      ...details,
    }),
  );
}