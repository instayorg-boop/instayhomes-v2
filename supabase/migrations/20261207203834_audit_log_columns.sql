-- Audit log: a human-readable summary and entity label, plus an index for the activity page.
alter table public.audit_log add column if not exists summary text not null default '';
alter table public.audit_log add column if not exists entity_label text not null default '';
create index if not exists audit_log_created_idx on public.audit_log (created_at desc);
