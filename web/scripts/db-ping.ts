import { neon } from "@neondatabase/serverless";
import { getDatabaseUrl } from "../src/lib/database-url";
import { loadWebEnv } from "../src/lib/load-env";

loadWebEnv();

async function main() {
  const sql = neon(getDatabaseUrl());
  const rows = await sql`SELECT 1 AS ok`;
  console.info("Neon HTTP OK:", rows[0]?.ok === 1 ? "yes" : rows);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});