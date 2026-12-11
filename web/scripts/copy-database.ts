import { neon } from "@neondatabase/serverless";
import { loadWebEnv } from "../src/lib/load-env";

loadWebEnv();

/**
 * One-off copy between two databases on the same Neon branch.
 * Ordered so foreign keys resolve; target tables must already be migrated.
 */
const TABLES = [
  "admin_users",
  "auth_users",
  "auth_accounts",
  "auth_sessions",
  "auth_verification_tokens",
  "persons",
  "songs",
  "song_persons",
  "submissions",
  "submission_files",
  "blob_objects",
  "extraction_jobs",
  "upload_rate_limits",
] as const;

function databaseUrlWithName(name: string): string {
  const base = process.env.DATABASE_URL;
  if (!base) throw new Error("DATABASE_URL not set");
  const url = new URL(base);
  url.pathname = `/${name}`;
  return url.toString();
}

function quoteIdent(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}

/** Neon's HTTP endpoint intermittently times out on cold connections. */
async function withRetry<T>(label: string, fn: () => Promise<T>): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      console.warn(`    retry ${attempt}/5 after error on ${label}`);
      await new Promise((r) => setTimeout(r, attempt * 1500));
    }
  }
  throw lastError;
}

function quoteLiteral(value: unknown): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "NULL";
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  if (value instanceof Date) return `'${value.toISOString()}'`;
  if (typeof value === "object") {
    return `'${JSON.stringify(value).replace(/'/g, "''")}'::jsonb`;
  }
  return `'${String(value).replace(/'/g, "''")}'`;
}

async function main() {
  const sourceName = process.argv[2] ?? "neondb";
  const targetName = process.argv[3] ?? "chordslanka";
  const apply = process.argv.includes("--apply");

  if (sourceName === targetName) {
    throw new Error("Source and target must differ");
  }

  const source = neon(databaseUrlWithName(sourceName));
  const target = neon(databaseUrlWithName(targetName));

  console.info(`copy ${sourceName} -> ${targetName}${apply ? "" : " (dry run)"}`);

  for (const table of TABLES) {
    const rows = (await withRetry(`read ${table}`, () =>
      source.query(`select * from ${quoteIdent(table)}`),
    )) as Record<string, unknown>[];

    const existing = (await withRetry(`count ${table}`, () =>
      target.query(`select count(*)::int as count from ${quoteIdent(table)}`),
    )) as { count: number }[];
    const targetCount = existing[0]?.count ?? 0;

    console.info(
      `  ${table}: ${rows.length} source row(s), ${targetCount} already in target`,
    );

    if (!apply || rows.length === 0) continue;

    if (targetCount > 0) {
      console.info(`    skipped — target not empty`);
      continue;
    }

    const columns = Object.keys(rows[0]!);
    const columnList = columns.map(quoteIdent).join(", ");

    for (const row of rows) {
      const values = columns.map((column) => quoteLiteral(row[column])).join(", ");
      await withRetry(`insert into ${table}`, () =>
        target.query(
          `insert into ${quoteIdent(table)} (${columnList}) values (${values}) on conflict do nothing`,
        ),
      );
    }
    console.info(`    inserted ${rows.length} row(s)`);
  }

  console.info(apply ? "done" : "dry run complete — re-run with --apply");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});