# Shop Manager

Offline-first, phone-first web app for small Indian retail shops: billing, inventory, customer and supplier credit, expenses, profit and sales insights. See [docs/SPEC.md](docs/SPEC.md) for the agreed MVP scope. Work is tracked as GitHub issues.

**Live:** https://crm.saivenkat2k16.workers.dev/

## Stack

React + TypeScript + Vite PWA · Tailwind · PowerSync (local SQLite, offline sync) · Supabase (Postgres + RLS, Auth, Mumbai region) · Cloudflare Workers static assets.

## Local development

1. `npm install`
2. Create `.env.local` (git-ignored):
   ```
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<publishable key>
   VITE_POWERSYNC_URL=https://<instance>.powersync.journeyapps.com
   ```
3. `npm run dev` → http://localhost:5173

## Commands

| Command | What it does |
|---|---|
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | End-to-end tests (Playwright, mobile Chrome) |
| `npm run test:db` | Database RLS tests against the linked Supabase project; always rolled back, no Docker needed |
| `npm run build` | Typecheck + production build |

## Database

- Migrations live in `supabase/migrations`. Apply with `npx supabase db push --remote`.
- New Supabase projects grant API roles no table privileges, so **every migration that creates a table must grant exactly what the app needs**; row-level security then decides which rows.
- Sync configuration: `powersync/sync-streams.yaml` is pasted into the PowerSync dashboard (Sync Streams → Deploy) whenever synced tables change.

## Deployment

Pushing to `main` triggers Cloudflare Workers Builds (`npm run build` then `npx wrangler deploy`, configured by `wrangler.jsonc`). Build-time variables (`VITE_*`, `NODE_VERSION`) are set in the Cloudflare dashboard. New deploy URLs must be added to Supabase → Authentication → URL Configuration → Redirect URLs.

## Known limits

- Supabase's built-in email sender allows only a few login emails per hour. Configure custom SMTP (e.g. Resend) before onboarding real users.
