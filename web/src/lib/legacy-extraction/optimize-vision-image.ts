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

const TESSERACT_TARGET_WIDTH_PX = 4000;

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
  let pipeline = enhanceForTesseract(image);
  if (width > 0 && width < TESSERACT_TARGET_WIDTH_PX) {
    const scale = Math.min(2, TESSERACT_TARGET_WIDTH_PX / width);
    if (scale > 1.05) {
      pipeline = pipeline.resize({
        width: Math.round(width * scale),
        kernel: sharp.kernel.lanczos3,
      });
    }
  } else if (width > TESSERACT_TARGET_WIDTH_PX) {
    pipeline = pipeline.resize({
      width: TESSERACT_TARGET_WIDTH_PX,
      withoutEnlargement: true,
    });
  }
  return pipeline.png().toBuffer();
}