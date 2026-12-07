-- Cover foreign keys flagged by the performance advisor (0001_unindexed_foreign_keys).
create index if not exists claims_assigned_to_idx on public.claims (assigned_to);
create index if not exists claims_listing_idx on public.claims (listing_id);
create index if not exists contact_events_listing_idx on public.contact_events (listing_id);
create index if not exists home_reports_assigned_to_idx on public.home_reports (assigned_to);
create index if not exists home_reports_user_idx on public.home_reports (user_id);
create index if not exists notify_requests_user_idx on public.notify_requests (user_id);
create index if not exists profiles_university_idx on public.profiles (university_id);
create index if not exists report_notes_claim_idx on public.report_notes (claim_reference);
create index if not exists report_notes_report_idx on public.report_notes (home_report_id);
create index if not exists saved_homes_listing_idx on public.saved_homes (listing_id);
create index if not exists team_members_invited_by_idx on public.team_members (invited_by);
