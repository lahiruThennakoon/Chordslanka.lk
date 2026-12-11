import sharp from "sharp";

const MAX_WIDTH_PX = 2400;

/** Keeps text sharp for vision APIs while avoiding huge base64 payloads. */
export async function optimizeImageBufferForVision(
  buffer: Buffer,
  mimeType: string,
): Promise<{ buffer: Buffer; mimeType: string }> {
  const lower = mimeType.toLowerCase();
  if (lower === "application/pdf" || lower.endsWith("/pdf")) {
    return { buffer, mimeType };
  }

  const image = sharp(buffer);
  const meta = await image.metadata();
  const width = meta.width ?? 0;
  if (width > 0 && width <= MAX_WIDTH_PX) {
    return { buffer, mimeType };
  }

  const png = await image
    .resize({ width: MAX_WIDTH_PX, withoutEnlargement: true })
    .png()
    .toBuffer();
  return { buffer: png, mimeType: "image/png" };
}