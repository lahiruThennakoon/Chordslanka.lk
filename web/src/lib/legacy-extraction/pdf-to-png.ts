import { PDFiumLibrary, type PDFiumPageRenderOptions } from "@hyzyla/pdfium";
import sharp from "sharp";

let libraryPromise: Promise<PDFiumLibrary> | null = null;

async function getPdfiumLibrary(): Promise<PDFiumLibrary> {
  if (!libraryPromise) {
    libraryPromise = PDFiumLibrary.init();
  }
  return libraryPromise;
}

async function bitmapToPng(options: PDFiumPageRenderOptions): Promise<Uint8Array> {
  const png = await sharp(options.data, {
    raw: {
      width: options.width,
      height: options.height,
      channels: 4,
    },
  })
    .png()
    .toBuffer();
  return new Uint8Array(png);
}

export function isPdfMime(mimeType: string | null | undefined): boolean {
  if (!mimeType) return false;
  const lower = mimeType.toLowerCase();
  return lower === "application/pdf" || lower.endsWith("/pdf");
}

/** Render scale (72 DPI × scale). 2 ≈ 144 DPI — readable for vision without huge payloads. */
export function getPdfRenderScale(): number {
  const raw = process.env.LEGACY_PDF_RENDER_SCALE?.trim();
  const n = raw ? Number.parseFloat(raw) : 3;
  return Number.isFinite(n) && n > 0 ? Math.min(n, 6) : 3;
}

export function getPdfMaxPages(): number {
  const raw = process.env.LEGACY_PDF_MAX_PAGES?.trim();
  const n = raw ? Number.parseInt(raw, 10) : 3;
  return Number.isFinite(n) && n > 0 ? Math.min(n, 10) : 3;
}

export async function rasterizePdfToPngPages(pdfBuffer: Buffer): Promise<Buffer[]> {
  const library = await getPdfiumLibrary();
  const document = await library.loadDocument(pdfBuffer);
  const maxPages = getPdfMaxPages();
  const scale = getPdfRenderScale();
  const pngPages: Buffer[] = [];

  try {
    for (const page of document.pages()) {
      if (pngPages.length >= maxPages) break;
      const rendered = await page.render({
        scale,
        render: bitmapToPng,
      });
      pngPages.push(Buffer.from(rendered.data));
    }
  } finally {
    document.destroy();
  }

  if (pngPages.length === 0) {
    throw new Error("PDF has no pages");
  }

  return pngPages;
}