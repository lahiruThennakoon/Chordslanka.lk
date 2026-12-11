import { readFileSync } from "node:fs";
import path from "node:path";

async function main() {
  const pdfPath = path.join(process.cwd(), ".diagnose", "source.pdf");
  const buffer = readFileSync(pdfPath);
  const { extractTextItems, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { items } = await extractTextItems(pdf, { pages: [1] });
  const page = items[0]!;

  for (const item of page.slice(0, 40)) {
    console.info(
      JSON.stringify({
        str: item.str,
        x: Math.round(item.x * 100) / 100,
        y: Math.round(item.y * 100) / 100,
        width: Math.round(item.width * 100) / 100,
        fontSize: item.fontSize,
        font: item.fontFamily,
      }),
    );
  }
  console.info(`total items: ${page.length}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});