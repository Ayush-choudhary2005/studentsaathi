-- Run this BEFORE deploying the code that uses it: admin login needs both tables.
-- Adds server-side admin sessions (so signing out really ends them) and rate limiting.
-- Only the server's secret key (service_role) can reach anything in this file.

create table if not exists public.admin_sessions (
  token_hash text primary key, -- SHA-256 of the cookie value; the token itself is never stored
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists public.rate_limits (
  key text primary key,
  hits integer not null,
  window_start timestamptz not null default now()
);

alter table public.admin_sessions enable row level security;
alter table public.rate_limits enable row level security;

revoke all on public.admin_sessions, public.rate_limits from anon, authenticated;
grant select, insert, update, delete on public.admin_sessions, public.rate_limits to service_role;

-- Counts one attempt and returns true while the caller is within the limit.
-- A single statement does the counting, so parallel requests cannot slip past it.
create or replace function public.hit_rate_limit(
  p_key text,
  p_max integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_hits integer;
begin
  delete from public.rate_limits where window_start < now() - interval '1 day';

  insert into public.rate_limits as r (key, hits, window_start)
  values (p_key, 1, now())
  on conflict (key) do update set
    hits = case
      when r.window_start < now() - make_interval(secs => p_window_seconds) then 1
      else r.hits + 1
    end,
    window_start = case
      when r.window_start < now() - make_interval(secs => p_window_seconds) then now()
      else r.window_start
    end
  returning hits into v_hits;

  return v_hits <= p_max;
end;
$$;

revoke execute on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;
