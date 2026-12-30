-- Run this BEFORE deploying the code that uses it. Until then nothing is imported,
-- but the portal and the admin panel keep working.
-- Lets the server add notices from official exam websites (see src/lib/notice-sync.ts).

-- Remembers every notice ever imported. It is separate from notifications so that a notice
-- the admin edits is never overwritten, and one the admin deletes never comes back.
create table if not exists public.imported_notices (
  source_key text primary key,
  imported_at timestamptz not null default now()
);

alter table public.imported_notices enable row level security;
revoke all on public.imported_notices from anon, authenticated;
grant select, insert, update, delete on public.imported_notices to service_role;

-- Publishes the notices that have not been imported before and returns how many were added.
-- Everything happens in one transaction, so two runs at once cannot add the same notice twice.
create or replace function public.import_notifications(p_items jsonb)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_added integer;
begin
  with items as (
    select distinct on (x.source_key) x.*
    from jsonb_to_recordset(p_items) as x(
      source_key text,
      board text,
      category text,
      title text,
      detail text,
      event_date text,
      status text,
      link_url text,
      published_at timestamptz
    )
    order by x.source_key
  ),
  fresh as (
    insert into public.imported_notices (source_key)
    select i.source_key from items i
    on conflict (source_key) do nothing
    returning source_key
  ),
  added as (
    insert into public.notifications
      (board, category, title, detail, event_date, status, link_url, is_published, created_at)
    -- The portal sorts by created_at, so use the date the notice was really published.
    select i.board, i.category, i.title, i.detail, i.event_date, i.status, i.link_url, true,
           least(i.published_at, now())
    from items i
    join fresh f on f.source_key = i.source_key
    returning 1
  )
  select count(*) into v_added from added;

  return v_added;
end;
$$;

revoke execute on function public.import_notifications(jsonb) from public, anon, authenticated;
grant execute on function public.import_notifications(jsonb) to service_role;
