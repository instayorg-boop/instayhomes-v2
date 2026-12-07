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

## 4. Admins
New users get a profile and the `student` role automatically. Admin is granted only with the
service role (SQL editor): `insert into public.user_roles (user_id, role) values ('<uuid>', 'admin');`

## 5. Server env
`SUPABASE_SERVICE_ROLE_KEY` (server only). Optional `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY`
override the `VITE_` values on the server. Admin server functions verify the Bearer token with
`auth.getUser` and check `user_roles` for `admin`; the old `ALLOW_UNAUTHENTICATED_ADMIN` flag is gone.
