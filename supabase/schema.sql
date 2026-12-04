-- Karibu Tena database setup. Safe to re-run.
-- Visitors can only ADD rows. Only the two admin Google accounts can READ them.

-- 1. Every click and step on the site
create table if not exists public.events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  session_id text not null check (char_length(session_id) <= 80),
  ref text check (ref is null or char_length(ref) <= 40),
  event text not null check (char_length(event) <= 40),
  path text check (path is null or char_length(path) <= 100),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 4000)
);

-- 2. Finished leak checks and waitlist sign-ups
create table if not exists public.leads (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  session_id text check (session_id is null or char_length(session_id) <= 80),
  ref text check (ref is null or char_length(ref) <= 40),
  restaurant text check (char_length(restaurant) <= 120),
  area text check (area is null or char_length(area) <= 120),
  contact_name text check (contact_name is null or char_length(contact_name) <= 120),
  role text check (role is null or char_length(role) <= 40),
  phone text check (phone is null or char_length(phone) <= 30),
  email text check (email is null or char_length(email) <= 160),
  consent boolean not null default false,
  answers jsonb not null default '{}'::jsonb check (pg_column_size(answers) < 8000),
  estimate jsonb not null default '{}'::jsonb check (pg_column_size(estimate) < 4000)
);

-- 3. Your outreach list: one row per restaurant
create table if not exists public.outreach (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  restaurant text not null,
  tag text not null unique,
  contact text,
  channel text default 'WhatsApp',
  sent_at timestamptz,
  notes text
);

-- 4. Outreach pipeline fields
alter table public.outreach add column if not exists area text;
alter table public.outreach add column if not exists biz_phone text;
alter table public.outreach add column if not exists maps_url text;
alter table public.outreach add column if not exists rating numeric;
alter table public.outreach add column if not exists reviews integer;
alter table public.outreach add column if not exists source text;
alter table public.outreach add column if not exists decision_maker text;
alter table public.outreach add column if not exists dm_role text;
alter table public.outreach add column if not exists dm_phone text;
alter table public.outreach add column if not exists stage text not null default 'To contact';
alter table public.outreach add column if not exists last_contact timestamptz;

alter table public.events enable row level security;
alter table public.leads enable row level security;
alter table public.outreach enable row level security;

-- Who counts as admin: your two Google accounts
create or replace function public.is_admin() returns boolean
language sql stable as $$
  select coalesce(lower(auth.jwt() ->> 'email') in ('sarunielvin@gmail.com', 'elvindigitalsolutions@gmail.com'), false)
$$;

-- Anyone may add events and leads (that's how the funnel is recorded)
drop policy if exists "anyone can add events" on public.events;
create policy "anyone can add events" on public.events
  for insert to anon, authenticated with check (true);

drop policy if exists "anyone can add leads" on public.leads;
create policy "anyone can add leads" on public.leads
  for insert to anon, authenticated with check (true);

-- Only the admins can read them
drop policy if exists "admin reads events" on public.events;
create policy "admin reads events" on public.events
  for select to authenticated using (public.is_admin());

drop policy if exists "admin reads leads" on public.leads;
create policy "admin reads leads" on public.leads
  for select to authenticated using (public.is_admin());

-- Outreach is admin-only for everything
drop policy if exists "admin manages outreach" on public.outreach;
create policy "admin manages outreach" on public.outreach
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create index if not exists events_ref_idx on public.events (ref);
create index if not exists events_event_idx on public.events (event);
create index if not exists events_created_idx on public.events (created_at desc);
create index if not exists outreach_stage_idx on public.outreach (stage);
