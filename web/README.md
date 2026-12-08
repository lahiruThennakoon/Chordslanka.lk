# Chordslanka web app

Next.js application for **chordslanka.lk** (public site + `/admin`).

## M0 (current)

- Drizzle schema + migration `drizzle/0000_m0_init.sql`
- File payloads in Neon Postgres table `blob_objects` (keys on `submission_files.storage_key`)
- Auth.js magic-link admin auth (allowlist in `admin_users`)
- Admin pages: `/admin`, `/admin/signin`, `/admin/queue` (empty state)
- APIs: `POST /api/admin/submissions/:id/approve`, `POST /api/admin/submissions/:id/reject`

## Setup

```bash
cp .env.example .env.local
# Set DATABASE_URL (or NEON_DATABASE_URL), AUTH_SECRET, AUTH_URL, ADMIN_SEED_EMAIL; optional RESEND_API_KEY for email
# CLI (migrate, seed) reads web/.env and web/.env.local via loadWebEnv()
npm run db:migrate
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