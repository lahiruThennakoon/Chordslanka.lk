import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { loadWebEnv } from "../src/lib/load-env";
import { getDatabaseUrl } from "../src/lib/database-url";

loadWebEnv();

const productionAuthUrl =
  process.env.VERCEL_PRODUCTION_URL?.trim() || "https://chordslanka.lk";

function req(name: string): string {
  const v = process.env[name]?.trim();
  if (!v) {
    throw new Error(`Missing ${name} in web/.env (required for Vercel import)`);
  }
  return v;
}

const lines = [
  `DATABASE_URL=${getDatabaseUrl()}`,
  `AUTH_SECRET=${req("AUTH_SECRET")}`,
  `AUTH_URL=${productionAuthUrl}`,
  `ADMIN_SEED_EMAIL=${req("ADMIN_SEED_EMAIL")}`,
  `EMAIL_FROM=${process.env.EMAIL_FROM?.trim() || "onboarding@resend.dev"}`,
];

const resend = process.env.RESEND_API_KEY?.trim();
if (resend) {
  lines.push(`RESEND_API_KEY=${resend}`);
}

const cronSecret = process.env.CRON_SECRET?.trim();
if (cronSecret) {
  lines.push(`CRON_SECRET=${cronSecret}`);
}

const openAiKey = process.env.OPENAI_API_KEY?.trim();
if (openAiKey) {
  lines.push(`OPENAI_API_KEY=${openAiKey}`);
}
if (process.env.OPENAI_EXTRACTION_MODEL?.trim()) {
  lines.push(
    `OPENAI_EXTRACTION_MODEL=${process.env.OPENAI_EXTRACTION_MODEL.trim()}`,
  );
}

if (process.env.TURNSTILE_ENABLED?.trim()) {
  lines.push(`TURNSTILE_ENABLED=${process.env.TURNSTILE_ENABLED.trim()}`);
}
if (process.env.TURNSTILE_SECRET_KEY?.trim()) {
  lines.push(`TURNSTILE_SECRET_KEY=${process.env.TURNSTILE_SECRET_KEY.trim()}`);
}
if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()) {
  lines.push(
    `NEXT_PUBLIC_TURNSTILE_SITE_KEY=${process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY.trim()}`,
  );
}

const out = resolve(__dirname, "../vercel-env.import");
writeFileSync(out, `${lines.join("\n")}\n`, "utf8");
console.info(`Wrote ${out}`);
console.info(`AUTH_URL=${productionAuthUrl}`);
console.info(
  "Vercel → Project → Settings → Environment Variables → Import .env → select this file → Production (+ Preview if needed) → Save → Redeploy.",
);