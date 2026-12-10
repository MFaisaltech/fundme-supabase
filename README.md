# FundMe — Transparent Money. Accountable Impact.

**Every rupee, visible.** Anyone can open a donation campaign. Every donation appears **live** on a public transparency feed. When money is spent, the campaign owner posts **photo proof** on the same page — for everyone. Nothing is hidden; that is the whole product.

Built live in 90 minutes at **Supabase Builder Day — Peshawar** (Dec 10, 2026).

## Supabase features used (4)

1. **Auth** — email sign-up / sign-in; only signed-in users can create campaigns and post proof.
2. **Postgres + Row Level Security** — `campaigns`, `donations`, `updates` tables. RLS makes everything **public-read** (transparency) while writes are restricted: only a campaign's owner can edit it or post proof; anyone can donate.
3. **Storage** — proof-of-work photos uploaded to the public `evidence` bucket.
4. **Realtime** — donations and proof posts stream to every open screen the second they happen (the live feed, the ticking total counter, progress bars) — no refresh.

## Stack

Next.js (App Router) + Supabase JS client. Dark "Glass Ledger" UI: one live TOTAL RAISED counter, glass cards, a single emerald accent.

## Run locally

```bash
npm install
# .env.local needs NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run dev
```

Database setup: run `FUNDME-SQL.sql` (tables + RLS + Realtime + Storage bucket) once in the Supabase SQL Editor.

## Demo script

"FundMe — every rupee, visible. Donate from your phone right now — watch it appear here, live. And when the money is spent, the proof photo goes on the same page, for everyone. Transparent money. Accountable impact."

Demo donations only — no real money moves. The transparency is the product.
