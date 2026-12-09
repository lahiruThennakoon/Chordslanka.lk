import { resolve } from "node:path";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";
import { getDatabaseUrl } from "../src/lib/database-url";
import { loadWebEnv } from "../src/lib/load-env";

loadWebEnv();

async function main() {
  const sql = neon(getDatabaseUrl());
  const db = drizzle(sql);
  const migrationsFolder = resolve(__dirname, "../drizzle");
  await migrate(db, { migrationsFolder });
  console.info("migrations applied successfully!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});