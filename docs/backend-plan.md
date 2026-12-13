# Backend plan

Goal: replace the browser-only demo data (24 `localStorage` keys, `instayhomes-*-demo`) with a real
backend on Supabase, then add authentication, then payments.

## Decisions

- Supabase project: **instay homes V2** (`zkvrgedjueguagoxruye`, eu-central-1). The
  `property-management-system` project is a different product and must not be touched.
- The repo owns the schema: SQL migrations in `supabase/migrations/`, applied to the V2 project.
- Lovable Cloud, Lovable's database management and Lovable secrets are not used.
- Images are stored in Cloudflare R2 (`instayhomes-media-dev` and `instayhomes-media-prod`).
  Supabase stores their public URLs; uploads are direct from the browser using short-lived URLs
  issued by the server. R2 credentials stay server-side in app-host secrets for uploads.
- Permanent admin deletion of a listing or an unlinked landlord requires an emailed one-time code
  to the configured admin security mailbox and typing `DELETE`. Listing records and related data
  are removed after legacy Supabase Storage media is cleaned up. R2 cleanup is temporarily
  disabled, so those objects may remain publicly accessible after deletion. Landlords with listings
  cannot be deleted. The `admin-deletion` Edge Function checks the caller's JWT, admin role, active
  team status and permission. Set `RESEND_API_KEY`, `RECEIPT_FROM`, and
  `DESTRUCTIVE_ACTIONS_EMAIL` in Supabase Edge Function secrets; the default mailbox is
  `instayorg@gmail.com`.
- Order: UI first (already built) -> universities -> listings -> other admin data -> auth -> payments.
- The pages only call helpers at the bottom of each `src/lib/*.ts` data file, so the swap happens in
  the data layer and the UI stays the same.

## Phase 0: Foundation

- Add `@supabase/supabase-js`, a server client and env vars (no secrets in the repo).
- Replace the `src/lib/store.ts` pattern with a data-access layer, one module per domain.
- Write the schema, RLS policies and generated TypeScript types.
- Seed script that loads today's demo data so the UI looks the same after the swap.
- Fix the shared contract (schema, types, function signatures) before any parallel work.

## Phase 1: Universities and campuses

- Tables: `universities`, `campuses` (lat/lng).
- Replace `src/lib/admin-universities.ts` and `src/lib/universities.ts`.
- Logo upload to R2, delete rules, campus-to-home distance still works.

## Phase 2: Listings

- Tables: `homes`, `rooms`, `home_universities` (distance), `photos`, `landlords`, video tours.
- Replace `src/lib/homes.ts` and `src/lib/admin-listings.ts`.
- Photo upload to R2; admin create/edit/remove/relist (`admin.listings.*`).
- Admin can export one listing as a ZIP with `listing.json`, general photos and room-specific photo
  folders; the JSON includes the listing, room, campus and landlord contact records.
- `search`, `listing`, `saved` and the home page read from the database; filters in SQL.
- Landlord side (`claim`, `landlords`) and the contact flow.

## Phase 3: Other admin data

- Landlords, partners, reports, blog, promos, traffic, and launch sign-ups.
- Audit log (`admin-audit`) as a real table written server-side.

## Phase 4: Authentication

- Email + password sign-in (no Google, no email verification for now), replacing the demo 6-digit code in `login.tsx` and `plans.tsx`.
- Roles (student, landlord, admin) in a separate `user_roles` table; profiles table.
- Server-function auth middleware; RLS enforces admin routes (today the UI is the only gate).
- Saved homes, contacts and reports move from the browser to per-user rows.
- Team and roles (`admin-team`) move onto real users.

## Phase 5: Payments (last)

- Plans (`plus.ts`), 30-day access, deposits, promo codes, admin finance pages.
- Provider to be confirmed (mobile money for Zambia, e.g. MTN/Airtel via a gateway).
- Server-side checkout, webhook confirmation, idempotency, append-only payments table.
- Access is granted only after the webhook confirms payment, never from the client.

## Parallel work (subagents)

After Phase 0 fixes the contract, one agent per domain, each owning its own files, each running its
own tests. Parallel reviewers: RLS/security (Supabase advisors) and UI regressions (vitest suite).
Phase 0, auth and payments are done in one thread because they are shared and risky.

## Server/client bundle boundary

Server-only modules use the `.server.ts` convention (TanStack Start import protection rejects them
in the client build): `src/lib/db/service.server.ts` (service-role client, `adminClient`),
`src/lib/db/r2.server.ts` (R2 S3 client and credentials),
`auth.server.ts` (`requireAdmin`, `requireUser`, `requirePermission`) and `admin-actor.server.ts`.
Client-reachable modules (`src/lib/db/*.ts`) keep only `createServerFn` exports and pure helpers.
A module-level helper that dynamically imports a `.server` module must be wrapped in
`createServerOnlyFn(...)`, otherwise the client build keeps the import and ships the chunk.
Guard: `bun run check:bundle` builds, then `scripts/check-bundle.mjs` fails if `.output/public`
contains our server identifiers or a `.server-*` chunk (supabase-js's own `auth.admin` code is
expected in the browser client and not matched). `src/test/bundle-boundary.test.ts` runs the same
check when a build exists.

## Payments: how it works (Lenco, mobile money)

- Tables `payments` and `subscriptions` (migration `20261208120000_payments.sql`). Clients can only read their own rows; every write is server-side. `confirm_payment` (service role only) is atomic and idempotent and is the only thing that grants 30 days.
- Edge functions (`supabase/functions`): `payments` (POST starts a collection with a server-fixed amount; GET polls status and asks Lenco directly if the webhook is late) and `lenco-webhook` (verifies `X-Lenco-Signature`, then re-checks the payment with Lenco before granting access, then sends the receipt via Resend, once).
- Secrets to set in Supabase (Edge Functions -> Secrets): `LENCO_API_TOKEN` (secret key), `RESEND_API_KEY`, `RECEIPT_FROM` (e.g. `Instay Homes <receipts@yourdomain>`; the domain must be verified in Resend).
- Webhook URL to paste in Lenco: `https://zkvrgedjueguagoxruye.supabase.co/functions/v1/lenco-webhook`.
- Not done yet: card payments (Lenco card endpoint (`POST /collections/card`) needs an encrypted payload and PCI DSS certification. No widget will be used), promo codes, international plan (invoiced by the team).

### Optional Lipila integration

- The Lipila integration is isolated in `lipila-payments` and `lipila-webhook`; the existing Lenco functions remain unchanged. Both use the same server-calculated prices, `payments` records, idempotent confirmation RPC, and receipt sender.
- The browser uses Lenco unless `VITE_PAYMENT_PROVIDER=lipila` is set at build time. Return to Lenco by setting it to `lenco` (or removing it) and rebuilding.
- For production, create a Lipila live merchant account at `https://dashboard.lipila.io`. Set `LIPILA_ENVIRONMENT=production`, the live `LIPILA_API_KEY`, and `LIPILA_WEBHOOK_SECRET` in the production Supabase project's Edge Function secrets. Do not put credentials in `.env`, browser code, or source control. Keep `RESEND_API_KEY` and `RECEIPT_FROM` configured for receipts.
- Lipila's production API is `https://blz.lipila.io/api/v1`. Configure its callback URL as `https://zkvrgedjueguagoxruye.supabase.co/functions/v1/lipila-webhook`; the payments function also sends it with each collection request. The webhook validates Lipila's documented HMAC-SHA256 signature and the signed event amount/currency before granting access.
- Deploy `lipila-payments` and `lipila-webhook` before setting `VITE_PAYMENT_PROVIDER=lipila` in the production app's build environment and rebuilding. `supabase/config.toml` disables Supabase JWT verification only for the webhook; Lipila authentication is checked using its signed webhook headers. Make the provider switch only after the live key and webhook secret are configured.
- The scheduled `lipila-reconcile` function checks pending Lipila payments once per minute for up to 24 hours after creation. It only settles provider-confirmed success/failure; any still pending after the window stay pending for manual review. Deploy the function, set `LIPILA_RECONCILE_CRON_SECRET` in Edge Function secrets, and store the same value in Supabase Vault as `lipila_reconcile_cron_secret` before applying `20261209200000_lipila_reconciliation_cron.sql`. The migration schedules the pg_cron job using pg_net. Do not store the cron secret in the repository.
- Lipila webhook and reconciliation diagnostics are available in the Supabase Edge Function logs. They record references, statuses, HTTP codes and safe provider validation details; they never log API keys, webhook signatures, phone numbers or email addresses.
- In SQL Editor, enable Vault if needed with `create extension if not exists supabase_vault with schema vault;`, then run `select vault.create_secret('<same generated secret>', 'lipila_reconcile_cron_secret', 'Lipila reconciliation cron authentication');` with the generated value entered only in the dashboard. Use a dedicated random secret, not a Supabase service-role key.
- A sandbox payment still writes to the configured Supabase database and calls `confirm_payment`; if sandbox testing is used later, use a separate development Supabase project, never production.
- Card payments (Lipila only): the checkout shows a Mobile money / Card toggle when `VITE_PAYMENT_PROVIDER=lipila`. `lipila-payments` receives `method: "card"` plus billing details (name, phone, address, city, postal code, country), which Lipila requires and which are passed through, never stored. It calls `POST /collections/card` and returns Lipila's `cardRedirectionUrl`; the browser then leaves for Lipila's hosted page, so card numbers never touch our servers or browser and no PCI scope is added. Card payments are stored in `payments` with `method = 'card'` and no phone or operator. Confirmation reuses the existing `lipila-webhook`, `settleLipila` status check and reconciliation cron (same `referenceId`, same `confirm_payment`). If Lipila returns no HTTPS checkout link, the attempt is failed immediately. Optional secret `SITE_URL` (default `https://instayhomes.com`) sets the `backUrl` Lipila sends customers to after an unsuccessful card payment.
- Official Lipila docs: [card collections](https://docs.lipila.io/docs/collections/bankcollections.html), [mobile-money collections](https://docs.lipila.io/docs/collections/momocollections.html), [collection status](https://docs.lipila.io/docs/collections/collection-status.html), [webhooks](https://docs.lipila.io/docs/billing/webhook.html), and [webhook security](https://docs.lipila.io/docs/security/webhook-security.html).
