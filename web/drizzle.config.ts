import { defineConfig } from "drizzle-kit";
import { getDatabaseUrl } from "./src/lib/database-url";
import { loadWebEnv } from "./src/lib/load-env";

loadWebEnv();

/** Schema URL for drizzle-kit generate/push. Applies SQL via `npm run db:migrate` (neon-http, see scripts/db-migrate.ts). */
export default defineConfig({
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: getDatabaseUrl(),
  },
});