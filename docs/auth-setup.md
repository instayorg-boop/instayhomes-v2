# Auth setup (Supabase dashboard)

Project "instay homes V2" (`zkvrgedjueguagoxruye`). Code: `src/lib/auth.ts` (client),
`src/lib/db/auth-server.ts` (server), `src/start.ts` (token middleware).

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
- **Server enforcement:** team changes use `requirePermission(request, "team")`
  (`src/lib/db/auth-server.ts`): the caller must be an admin AND an active `team_members` row whose
  role has the permission. The no-last-owner, no-self-demotion and no-self-deactivation rules are
  checked again on the server (`src/lib/db/team.ts`). Other admin functions still only require the
  `admin` role. An admin who is in `user_roles` but has no team row can use those functions but sees
  no admin menu; add them to the team.
- **Activity log:** every admin change is a row in `audit_log` (`area`, `entity_id`, `entity_label`,
  `action`, `summary`, `reason`, `by_name`, `by_id`, `created_at`). `by_name` / `by_id` come from the
  verified admin (team name, auth user id), never from the request. Admins can read it (RLS); the
  Activity page and each record's history read it through `fetchAuditFn`.
- **Emergency access:** granting `admin` directly with
  `insert into public.user_roles (user_id, role) values ('<uuid>', 'admin');` still works but the
  person is not a team member until they have a `team_members` row.

## 5. Server env

`SUPABASE_SERVICE_ROLE_KEY` (server only). Optional `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY`
override the `VITE_` values on the server. Admin server functions verify the Bearer token with
`auth.getUser` and check `user_roles` for `admin`; the old `ALLOW_UNAUTHENTICATED_ADMIN` flag is gone.
