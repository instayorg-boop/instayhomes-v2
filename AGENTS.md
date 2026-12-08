## Backend ownership

The backend is owned in this repo, not by Lovable. Supabase project: `instay homes V2`
(`zkvrgedjueguagoxruye`). Schema changes are SQL migrations in `supabase/migrations/`, applied
to that project. Do not use Lovable Cloud or Lovable's database/secrets management. Never put
secret values in the repo. See `docs/backend-plan.md`.

- Keep access-fee reassurance and the agent comparison in shared browser-safe components so pricing, checkout, and listing pages present the same terms without changing payment or authentication behavior.
- Empty data hides the whole section, heading and copy included; a page's main list gets an empty state that says why and offers a next step, and a load failure shows an error instead.
- Show stress-test controls only in explicitly selected non-default development data modes so they cannot cover public contact actions in the normal preview.
