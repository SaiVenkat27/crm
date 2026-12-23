# CLAUDE.md

Shop Manager: an offline-first PWA for small Indian retail shops. The first customer is a clothing shop. The plan is a multi-business subscription product later. Read [docs/SPEC.md](docs/SPEC.md) for scope and [README.md](README.md) for setup and commands. Work is tracked as GitHub issues on `SaiVenkat27/crm`, each with acceptance criteria and blocked-by links. Start a ticket by reading its issue.

## Working with the owner

- Claude writes code, migrations and config. The owner runs every **production** change: `npx supabase db push --remote`, and changes in the Supabase, PowerSync and Cloudflare dashboards. Hand over the exact command or steps, and ask before running anything that is not read-only against the live project.
- `npm run test:db` (RLS tests against live, always rolled back) is approved, but it needs `--yes` consent from the CLI, which the script passes.
- The owner sometimes commits and pushes between steps. Check `git status` and `git log` before committing.
- End a ticket with a commit containing `Closes #N`, plus a short verification comment on the issue.

## Architecture rules

- **Tenancy:** every tenant table has `business_id`, has RLS enabled, and uses policies built on `public.is_member()` / `public.is_owner()`. Never let clients write `businesses.plan`.
- **Grants:** new Supabase projects give API roles **no** table privileges. Every migration that creates a table must explicitly `grant` exactly what `authenticated` needs, and `all` to `service_role`. `anon` gets nothing.
- **Ledgers:** stock, customer and supplier balances, and cash are append-only ledger rows. Current values are sums of those rows. Never add a mutable quantity or balance column.
- **Adding or changing a synced table** takes four coordinated changes:
  1. A migration in `supabase/migrations/`, with RLS and grants.
  2. The matching table in `src/sync/schema.ts`.
  3. A query in `powersync/sync-streams.yaml`, which the owner redeploys in the PowerSync dashboard.
  4. An RLS test in `supabase/tests/`.
- **Writes** go to local SQLite via PowerSync (`db.execute`) so they work offline. Use server RPCs only for operations that must be atomic or authoritative, such as onboarding.
- **Upload errors:** classes 22 and 23 are discarded. Everything else, including 42501 permission errors, stays queued. Never discard data silently. #4 will surface rejected writes to the owner.
- Money and stock logic is written **test-first** with Vitest. The ledger, weighted average cost, GST, limits and profit must never be wrong.
- All UI text goes through i18n (`src/i18n/en.json`). The UI is English only for now.
- The design is phone-first: large tap targets, readable at 360px width.

## Environment gotchas

- Windows, with the project inside OneDrive. `npm install` is slow, so run long installs in the background.
- In Git Bash, `gh` is not on PATH. Use `export PATH="/c/Program Files/GitHub CLI:$PATH"`.
- Supabase CLI commands default to a local Docker stack, and Docker is not installed. Always pass `--remote`. `supabase test db` needs Docker; use `npm run test:db` instead.
- PowerSync uses **Sync Streams** (`config: edition: 3`), not the legacy `bucket_definitions`.
- Cloudflare deploys via Workers Builds with static assets (`wrangler.jsonc`) on every push to `main`.
- Supabase's built-in email sender is rate-limited to a few per hour. See #20.

## Pending carry-overs

- #2: replace the raw `email rate limit exceeded` error on the login screen with a friendly i18n message.
