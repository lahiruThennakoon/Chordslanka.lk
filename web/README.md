# Chordslanka web app

Next.js application for **chordslanka.lk** (public site + `/admin`).

## Features

### M0

- Drizzle schema + migration `drizzle/0000_m0_init.sql`
- File payloads in Neon Postgres table `blob_objects` (keys on `submission_files.storage_key`)
- Auth.js magic-link admin auth (allowlist in `admin_users`)
- Admin pages: `/admin`, `/admin/signin`, `/admin/queue` (empty state)
- APIs: `POST /api/admin/submissions/:id/approve`, `POST /api/admin/submissions/:id/reject`

### M1
- Admin review queue at `/admin/queue`

### M2
- Public upload at `/upload` (title, artist, contributor, file ≤ 1 MB)
- Rate limit: 5/hour, 20/day per IP (Neon `upload_rate_limits` table)
- Optional Turnstile when `TURNSTILE_ENABLED=true`

### M3
- Admin song editor at `/admin/songs/[id]` (lyric + chord lines, status, key)
- Public published song page at `/songs/[id]` (contributor when published)
- Approve from queue opens the editor for the new song

### M5 (search v1)
- Public search at `/search` — title or artist, **published** songs only (case-insensitive partial match)

### Admin dashboard (Phase 8 v1)
- `/admin` — song counts by status + pending submission count
- `/admin/songs` — browse and edit songs (latest 100 by update time)

### Admin dashboard (Phase 8 v2) + M4 foundation
- `/admin` — queue split (public/legacy), catalog by source, top artists, legacy job metrics
- `/admin/legacy` — staff import JPG/PDF (≤1 MB) → pending legacy queue + extraction job
- Cron `GET /api/cron/legacy-extract` (set `CRON_SECRET` on Vercel) or `npm run legacy:extract` locally
- Migration `drizzle/0002_legacy_extraction.sql` — run `npm run db:migrate` on production Neon
- Legacy AI: set `OPENAI_API_KEY` for JPG/PNG/PDF vision (default model `gpt-4o`). PDFs are rasterized via PDFium (optional `LEGACY_PDF_MAX_PAGES`, `LEGACY_PDF_RENDER_SCALE`). Sinhala OCR is often wrong — edit **OCR text** in the song editor and **Apply parse**. Migration `0003_extraction_ocr_transcript.sql` stores raw OCR per job.

## Setup

```bash
cp .env.example .env.local
# Set DATABASE_URL (or NEON_DATABASE_URL), AUTH_SECRET, AUTH_URL, ADMIN_SEED_EMAIL; optional RESEND_API_KEY for email
# CLI (migrate, seed) reads web/.env and web/.env.local via loadWebEnv()
npm run db:migrate   # neon-http (scripts/db-migrate.ts), not drizzle-kit websocket
npm run seed:admin
npm run dev
```

### Resend (magic-link email)

1. Create an API key at [resend.com/api-keys](https://resend.com/api-keys).
2. In `web/.env`, set `RESEND_API_KEY=re_...`.
3. **Quick test:** `EMAIL_FROM=onboarding@resend.dev` (already in `.env`) — Resend only delivers to the email address on your Resend account (e.g. your Gmail).
4. **Production:** add domain **chordslanka.lk** in Resend → DNS records → set `EMAIL_FROM` to an address on that domain.
5. Restart `npm run dev` after changing `.env`.

Without `RESEND_API_KEY`, magic links are printed in the dev terminal as `[auth] Magic link`.

## Vercel

Set the project **root directory** to `web`. Configure the same environment variables in the Vercel dashboard.

From `web/`, generate a gitignored import file (uses `web/.env`, sets production `AUTH_URL`):

```bash
npm run prepare:vercel-env
```

Then Vercel → **Settings** → **Environment Variables** → **Import .env** → `vercel-env.import` → **Production** → redeploy.

## Custom domain — chordslanka.lk

Do these in order after the Vercel project is linked to GitHub and deploys successfully on `*.vercel.app`.

### 1. Vercel — attach the domain

1. Vercel → your project → **Settings** → **Domains**.
2. Add **`chordslanka.lk`** (apex).
3. Add **`www.chordslanka.lk`** and set it to **redirect** to `chordslanka.lk` (recommended).
4. Copy the **DNS records** Vercel shows (exact values depend on your registrar).

Typical records at your **.lk registrar** (DNS panel for chordslanka.lk):

| Host | Type | Value |
|------|------|--------|
| `@` (apex) | **A** | `76.76.21.21` |
| `www` | **CNAME** | `cname.vercel-dns.com` |

If the registrar does not support apex **A** records, use **Vercel nameservers** instead (Vercel Domains UI → “Use Vercel DNS” and point the domain’s NS at your registrar).

Wait for DNS (often 5–60 minutes; .lk can take longer). Vercel should show **Valid Configuration** for both hostnames.

### 2. Production env — canonical URL

In Vercel → **Environment Variables** → **Production**:

| Variable | Value |
|----------|--------|
| `AUTH_URL` | `https://chordslanka.lk` (no trailing slash) |
| `RESEND_API_KEY` | your Resend API key |
| `EMAIL_FROM` | see step 3 |

Redeploy after any change. Magic links in email **must** use this URL (not `*.vercel.app`).

Optional in local `web/.env` when regenerating imports:

```bash
VERCEL_PRODUCTION_URL=https://chordslanka.lk
npm run prepare:vercel-env
```

### 3. Resend — email on your domain

Until the domain is verified, keep `EMAIL_FROM=onboarding@resend.dev` (sandbox only sends to your Resend account email).

For real admin addresses:

1. [Resend](https://resend.com/domains) → **Add domain** → `chordslanka.lk`.
2. Add the **SPF / DKIM** (and any **MX** if shown) records in the **same DNS zone** as step 1.
3. When Resend shows **Verified**, set e.g. `EMAIL_FROM=Chordslanka Admin <admin@chordslanka.lk>` in Vercel Production and redeploy.

### 4. Smoke test

- [ ] `https://chordslanka.lk` loads the home page (SSL padlock).
- [ ] `https://www.chordslanka.lk` redirects to apex (if configured).
- [ ] `/admin/signin` → checklist shows `AUTH_URL: https://chordslanka.lk` and `RESEND_API_KEY: set`.
- [ ] Magic link email arrives; link host is `chordslanka.lk`, sign-in works.

### 5. Registrar notes (.lk)

You manage DNS where you bought the domain (e.g. registrar portal or NIC-linked panel). You do **not** need to change nameservers unless you choose Vercel DNS. Keep one DNS zone authoritative—do not duplicate conflicting A/CNAME records elsewhere.