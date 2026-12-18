-- Request tracking: adds the "approved" and "cancelled" statuses.
-- Run once in Supabase: SQL Editor > New query > paste > Run. Safe to run again.
-- The status history and the notes for the customer are kept in the existing `meta` column.
alter table public.submissions drop constraint if exists submissions_status_check;
alter table public.submissions add constraint submissions_status_check
  check (status in ('new', 'approved', 'in_progress', 'waiting', 'resolved', 'closed', 'cancelled'));
