import { writeFileSync } from "node:fs";
import path from "node:path";
import { loadWebEnv } from "../src/lib/load-env";

loadWebEnv();

// Production stores data in a different database on the same Neon branch.
const dbNameOverride = process.env.DIAGNOSE_DB_NAME?.trim();
if (dbNameOverride && process.env.DATABASE_URL) {
  const url = new URL(process.env.DATABASE_URL);
  url.pathname = `/${dbNameOverride}`;
  process.env.DATABASE_URL = url.toString();
}

import { ilike } from "drizzle-orm";
import { eq } from "drizzle-orm";
import { getDb } from "../src/db";
import { submissionFiles, submissions } from "../src/db/schema";
import { getBlobStore } from "../src/lib/storage";

/** Dump the real upload plus every transcript path so we can compare them by eye. */
async function main() {
  const needle = process.argv[2] ?? "bambareku";
  const db = getDb();

  const rows = await db
    .select({
      id: submissions.id,
      title: submissions.title,
      artistName: submissions.artistName,
    })
    .from(submissions)
    .where(ilike(submissions.title, `%${needle}%`))
    .limit(5);

  if (rows.length === 0) {
    const all = await db
      .select({ id: submissions.id, title: submissions.title })
      .from(submissions)
      .limit(50);
    console.error(`No submission title matching "${needle}". Available:`);
    console.error(all);
    process.exit(1);
  }

  const sub = rows[0]!;
  console.info("submission:", sub);

  const files = await db
    .select({
      storageKey: submissionFiles.storageKey,
      mimeType: submissionFiles.mimeType,
      originalFilename: submissionFiles.originalFilename,
    })
    .from(submissionFiles)
    .where(eq(submissionFiles.submissionId, sub.id))
    .limit(1);

  const file = files[0];
  if (!file) {
    console.error("No file for submission");
    process.exit(1);
  }
  console.info("file:", file);

  const buffer = await getBlobStore().get(file.storageKey);
  if (!buffer) {
    console.error("Blob bytes missing");
    process.exit(1);
  }

  const outDir = path.join(process.cwd(), ".diagnose");
  const pdfPath = path.join(outDir, "source.pdf");
  const { mkdirSync } = await import("node:fs");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(pdfPath, buffer);
  console.info("saved:", pdfPath, buffer.length, "bytes");

  const { extractEmbeddedPdfText } = await import(
    "../src/lib/legacy-extraction/pdf-extract-text"
  );
  const embedded = await extractEmbeddedPdfText(buffer).catch(
    (e) => `ERROR: ${String(e)}`,
  );
  console.info("\n=== EMBEDDED PDF TEXT ===\n");
  console.info(embedded);
  writeFileSync(path.join(outDir, "embedded.txt"), String(embedded), "utf8");

  const { rasterizePdfToPngPages } = await import(
    "../src/lib/legacy-extraction/pdf-to-png"
  );
  const pages = await rasterizePdfToPngPages(buffer);
  console.info("\nrasterized pages:", pages.length);
  writeFileSync(path.join(outDir, "page-1.png"), pages[0]!);

  const { recognizeImageWithTesseract } = await import(
    "../src/lib/legacy-extraction/tesseract-ocr"
  );
  const ocrStart = Date.now();
  const { isSinhalaLyricLine } = await import(
    "../src/lib/legacy-extraction/merge-pdf-text-with-ocr"
  );
  // Mirror the extractor: a text layer with lyrics means chords come from it.
  const lyricsOnly = String(embedded ?? "")
    .split(/\r?\n/)
    .some((line) => isSinhalaLyricLine(line));
  const tess = await recognizeImageWithTesseract(pages[0]!, { lyricsOnly }).catch(
    (e) => `ERROR: ${String(e)}`,
  );
  console.info(`\ntesseract took ${Date.now() - ocrStart}ms`);
  console.info("\n=== TESSERACT (sin) ===\n");
  console.info(tess);
  writeFileSync(path.join(outDir, "tesseract.txt"), String(tess), "utf8");

  const { mergePdfTextWithOcr } = await import(
    "../src/lib/legacy-extraction/merge-pdf-text-with-ocr"
  );
  const merged = mergePdfTextWithOcr(String(embedded), String(tess));
  console.info("\n=== MERGED (pdf chords + ocr lyrics) ===\n");
  console.info(merged.text);
  console.info(
    `\nreplaced ${merged.replacedLines}/${merged.lyricLines} lyric lines`,
  );
  writeFileSync(path.join(outDir, "merged.txt"), merged.text, "utf8");

  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});