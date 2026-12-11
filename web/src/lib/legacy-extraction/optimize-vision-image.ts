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
    const enhanced = await enhanceForOcr(image).png().toBuffer();
    return { buffer: enhanced, mimeType: "image/png" };
  }

  const png = await enhanceForOcr(image)
    .resize({ width: MAX_WIDTH_PX, withoutEnlargement: true })
    .png()
    .toBuffer();
  return { buffer: png, mimeType: "image/png" };
}

function enhanceForOcr(pipeline: sharp.Sharp): sharp.Sharp {
  return pipeline.grayscale().normalize().sharpen({ sigma: 1.2 });
}

/**
 * Width fed to Tesseract. 4000 reads Sinhala best but costs roughly four
 * times the pixels of 2000, which a memory-capped serverless function cannot
 * always hold alongside the decoder; step down there unless told otherwise.
 */
function getTesseractTargetWidth(): number {
  const raw = process.env.TESSERACT_TARGET_WIDTH?.trim();
  if (raw) {
    const n = Number.parseInt(raw, 10);
    if (Number.isFinite(n) && n >= 800) return Math.min(n, 6000);
  }
  return process.env.VERCEL ? 3000 : 4000;
}

function enhanceForTesseract(pipeline: sharp.Sharp): sharp.Sharp {
  return pipeline
    .grayscale()
    .normalize()
    .linear(1.15, -18)
    .sharpen({ sigma: 1.6 });
}

/** Higher-res, high-contrast raster for Tesseract (Sinhala needs readable glyphs). */
export async function optimizeImageBufferForTesseract(
  buffer: Buffer,
): Promise<Buffer> {
  const image = sharp(buffer);
  const meta = await image.metadata();
  const width = meta.width ?? 0;
  // Upscaling a vector-rendered page measurably helps Tesseract separate
  // similar Sinhala glyphs such as ව and ච.
  const targetWidth = getTesseractTargetWidth();
  let pipeline = enhanceForTesseract(image);
  if (width > 0 && width !== targetWidth) {
    pipeline = pipeline.resize({
      width: targetWidth,
      kernel: sharp.kernel.lanczos3,
    });
  }
  return pipeline.png().toBuffer();
}