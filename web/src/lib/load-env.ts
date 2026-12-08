import { config } from "dotenv";
import { resolve } from "node:path";

/** Load .env.local then .env from the web app root (for CLI scripts and drizzle-kit). */
export function loadWebEnv(): void {
  const root = resolve(__dirname, "../..");
  config({ path: resolve(root, ".env.local") });
  config({ path: resolve(root, ".env") });
}