# Auth setup (Supabase dashboard)

Project "instay homes V2" (`zkvrgedjueguagoxruye`). Code: `src/lib/auth.ts` (client),
`src/lib/db/auth.server.ts` (server), `src/start.ts` (token middleware).

## 1. Email OTP

- Authentication -> Providers -> Email: enabled. Confirm email on. Email OTP length 6, expiry 3600s or less.
- Authentication -> Email Templates -> **Magic Link** (and **Confirm signup**, used for first sign-in):
  the body must include the code, e.g. `Your Instay Homes code is {{ .Token }}`. Without
  `{{ .Token }}` users get a link instead of a 6-digit code.
- Configure custom SMTP before launch (the built-in sender is heavily rate limited).

## 2. Google

- Google Cloud Console -> APIs & Services -> Credentials -> OAuth client (Web). Authorised redirect
  URI: `https://zkvrgedjueguagoxruye.supabase.co/auth/v1/callback`.
- Supabase -> Authentication -> Providers -> Google: paste client ID and secret, enable.

## 3. URL configuration

- Authentication -> URL Configuration -> Site URL: the production origin.
- Redirect URLs: production origin `/**`, any preview origin `/**`, and `http://localhost:3000/**`
  (or the dev port). `signInWithGoogle` redirects to `window.location.origin + path`, so every
  origin you use must be listed.

## 4. Admins and the team

New users get a profile and the `student` role automatically. Admin access comes from the **team**
(`public.team_members`), never from the client.

- **Invite from the admin:** an owner uses Team -> Invite someone. That inserts a `team_members` row
  with status `invited`. When the person confirms that email (first sign-in with the 6-digit code, or
  Google), the database trigger `link_team_invite` links their user, sets the row `active` and grants
  the `admin` role. Only a _confirmed_ email counts. If the person already has a confirmed account, the
  invite links and activates them immediately. No email is sent yet: tell them to sign in with the
  invited address.
- **The first owner** (nobody is on the team yet, so nobody can invite): insert an owner row with the
  service role / SQL editor, status `invited`. They become admin on their first confirmed sign-in:

  ```sql
  insert into public.team_members (name, email, role, status)
  values ('Your Name', 'you@example.com', 'owner', 'invited');
  ```

  Then sign in with that email. The link happens when the email is confirmed, so it only works for
  someone who has not confirmed an account yet. If that person already has a confirmed account, insert
  the row as `status = 'active'` with their `user_id`, and grant the role:
  `insert into public.user_roles (user_id, role) values ('<uuid>', 'admin');`.

- **Roles:** owner, manager, editor, support (`src/lib/team-core.ts`). Deactivating a member removes
  their `admin` role (trigger `sync_team_admin_role`); reactivating restores it.
- **Server enforcement:** every admin server function is permission-checked on the server:
  `adminClient(permission)` / `adminActor(permission)` (`src/lib/db/service.server.ts`,
  `admin-actor.server.ts`) call `requirePermission` (`src/lib/db/auth.server.ts`): the caller must
  be an admin AND an _active_ `team_members` row whose role has the permission (or ANY of a list).
  The permission argument is required, so a new admin function cannot skip it. Mapping, using the
  same names as the UI gating (`src/lib/admin-team.ts`): listings -> `listings` (reading listings
  also allows landlords, universities, reports, users.view, which show listing data); landlords ->
  `landlords`; universities and uploads for universities -> `universities`; listing photo uploads ->
  `listings`; reports and claims -> `reports`; blog -> `blog`; promos and partners -> `promos`
  (reading also allows traffic, users.view and the finance permissions); campaigns -> `traffic`;
  unlinking a campus -> listings or universities; hiding a landlord's listings -> listings or
  landlords; team -> `team`. The audit log: writing a row needs a permission of that row's area
  (`AREA_WRITE` in `src/lib/db/audit.ts`); reading returns only the areas the role may see, and the
  `activity` permission sees all. The no-last-owner, no-self-demotion and no-self-deactivation
  rules are checked again on the server (`src/lib/db/team.ts`).
- **Admins with no team row are denied.** An admin who is in `user_roles` but has no active
  `team_members` row gets 403 from every admin function. The only exceptions are `fetchTeamFn` and
  `touchActiveFn`, which return/update their own status (so the UI can say "you are not on the
  team"). Add them to the team to give access. Deny by default is the safe choice: an unmapped admin
  has no known role, so no permission can be assumed.
- **Activity log:** every admin change is a row in `audit_log` (`area`, `entity_id`, `entity_label`,
  `action`, `summary`, `reason`, `by_name`, `by_id`, `created_at`). `by_name` / `by_id` come from the
  verified admin (team name, auth user id), never from the request. Admins can read it (RLS); the
  Activity page and each record's history read it through `fetchAuditFn`.
- **Emergency access:** granting `admin` directly with
  `insert into public.user_roles (user_id, role) values ('<uuid>', 'admin');` still works but the
  person can do nothing in the admin until they have an active `team_members` row.

## 5. Server env

`SUPABASE_SERVICE_ROLE_KEY` (server only; if your host refuses names starting with `SUPABASE_`, name it `SERVICE_ROLE_KEY` or `DB_SERVICE_ROLE_KEY`; the URL can then be `DB_URL`, and falls back to the public `VITE_SUPABASE_URL`). Do NOT use the Supabase Edge Functions secrets page: this app's server runs on your web host, not on Edge Functions. Optional `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY`
override the `VITE_` values on the server. Admin server functions verify the Bearer token with
`auth.getUser` and check `user_roles` for `admin`; the old `ALLOW_UNAUTHENTICATED_ADMIN` flag is gone.

## 6. Abuse limits on public writes

`createReportFn` and `createNotifyRequestFn` (guests allowed) have in-code caps counted from the
database: reports per listing per hour (guests), 300 reports per hour overall, 200 notify requests
per hour overall and 50 per university per hour (`src/lib/db/activity.ts`). These stop floods but are
shared by every visitor, so a determined attacker can still use up the quota for everyone. Real rate
limiting per IP and a CAPTCHA (e.g. at the CDN/edge, or Turnstile) are still needed before launch.

## 7. Uploads

The `media` bucket accepts JPEG, PNG, WebP and GIF up to 8 MB. SVG is not accepted anywhere (it can
carry script); the admin upload checks (`src/lib/db/uploads.ts`) match. A logo can still be set by
pasting an image link, which is not checked for type.
