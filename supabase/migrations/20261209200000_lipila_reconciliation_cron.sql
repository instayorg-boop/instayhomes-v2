create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
create extension if not exists supabase_vault with schema vault;

do $$
begin
  if not exists (
    select 1
    from vault.decrypted_secrets
    where name = 'lipila_reconcile_cron_secret'
  ) then
    raise exception 'Create the lipila_reconcile_cron_secret Vault secret before applying this migration.';
  end if;
end
$$;

select cron.unschedule(jobid)
from cron.job
where jobname = 'lipila-pending-reconcile';

select cron.schedule(
  'lipila-pending-reconcile',
  '* * * * *',
  $job$
    select net.http_post(
      url := 'https://zkvrgedjueguagoxruye.supabase.co/functions/v1/lipila-reconcile',
      headers := jsonb_build_object(
        'content-type', 'application/json',
        'x-cron-secret',
        (
          select decrypted_secret
          from vault.decrypted_secrets
          where name = 'lipila_reconcile_cron_secret'
          limit 1
        )
      ),
      body := jsonb_build_object('scheduled_at', now())
    );
  $job$
);
