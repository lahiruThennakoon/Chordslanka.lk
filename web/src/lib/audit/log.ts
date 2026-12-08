export function logAdminAction(
  action: "approve" | "reject",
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