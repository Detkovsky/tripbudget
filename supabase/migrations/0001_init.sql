-- Tripbudget: accounts, visited countries, saved searches and price alerts.
-- Not used by v0.1 yet (it keeps state in the browser); this is the schema for sign-in.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  locale text not null default 'en' check (locale in ('ru', 'en')),
  home_origin text not null default 'tlv',
  passports text[] not null default '{IL}',
  created_at timestamptz not null default now()
);

create table public.travellers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles on delete cascade,
  name text not null,
  kind text not null check (kind in ('adult', 'child', 'infant')),
  created_at timestamptz not null default now()
);
create index travellers_owner_idx on public.travellers (owner_id);

-- per traveller, so "new for the kids" works
create table public.visited_countries (
  traveller_id uuid not null references public.travellers on delete cascade,
  iso2 char(2) not null check (iso2 ~ '^[A-Z]{2}$'),
  liked boolean,
  visited_on date,
  primary key (traveller_id, iso2)
);

create table public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles on delete cascade,
  params jsonb not null,
  created_at timestamptz not null default now()
);
create index saved_searches_owner_idx on public.saved_searches (owner_id);

create table public.price_alerts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles on delete cascade,
  search_id uuid references public.saved_searches on delete cascade,
  destination_id text not null,
  threshold_usd integer not null check (threshold_usd > 0),
  last_seen_usd integer,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index price_alerts_owner_idx on public.price_alerts (owner_id);
create index price_alerts_search_idx on public.price_alerts (search_id);

alter table public.profiles enable row level security;
alter table public.travellers enable row level security;
alter table public.visited_countries enable row level security;
alter table public.saved_searches enable row level security;
alter table public.price_alerts enable row level security;

create policy "own profile" on public.profiles for all to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "own travellers" on public.travellers for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "own visited" on public.visited_countries for all to authenticated
  using (exists (select 1 from public.travellers t where t.id = traveller_id and t.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.travellers t where t.id = traveller_id and t.owner_id = (select auth.uid())));
create policy "own searches" on public.saved_searches for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "own alerts" on public.price_alerts for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
