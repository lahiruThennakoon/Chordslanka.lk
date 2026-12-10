import { loadWebEnv } from "../src/lib/load-env";

loadWebEnv();

import { getDb } from "../src/db";
import { runLegacyExtractionBatch } from "../src/server/services/legacy-extraction";

async function main() {
  const result = await runLegacyExtractionBatch(getDb());
  console.info(JSON.stringify(result, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});