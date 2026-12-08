import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { getDatabaseUrl } from "@/lib/database-url";
import * as schema from "./schema";

export function createDb() {
  const url = getDatabaseUrl();
  const sql = neon(url);
  return drizzle(sql, { schema });
}

export type Db = ReturnType<typeof createDb>;

let _db: Db | undefined;

export function getDb(): Db {
  if (!_db) {
    _db = createDb();
  }
  return _db;
}