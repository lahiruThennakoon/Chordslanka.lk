import { loadWebEnv } from "../src/lib/load-env";

loadWebEnv();
import { eq } from "drizzle-orm";
import { createDb } from "../src/db";
import { adminUsers } from "../src/db/schema";

async function main() {
  const email = process.env.ADMIN_SEED_EMAIL?.trim().toLowerCase();
  if (!email) {
    throw new Error("Set ADMIN_SEED_EMAIL in the environment");
  }

  const db = createDb();
  const existing = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.email, email))
    .limit(1);

  if (existing.length > 0) {
    console.info(`Admin already seeded: ${email}`);
    return;
  }

  await db.insert(adminUsers).values({ email });
  console.info(`Seeded admin: ${email}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});