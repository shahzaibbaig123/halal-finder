-- Halal Finder — community layer schema.
-- Paste this into the Supabase SQL editor (Database → SQL) of a free-tier
-- project, then create a public storage bucket named "venue-photos"
-- (Storage → New bucket → public, 2 MB file size limit).

-- ─── Reviews ────────────────────────────────────────────────────────────
create table if not exists public.reviews (
  id          uuid primary key default gen_random_uuid(),
  venue_id    text not null,                -- 'osm-node-…' or submission id
  rating      smallint check (rating between 1 and 5),
  halal_signal text not null check (halal_signal in ('confirmed', 'not_halal', 'unsure')),
  comment     text check (char_length(comment) <= 1000),
  photo_url   text,
  created_at  timestamptz not null default now()
);

create index if not exists reviews_venue_idx on public.reviews (venue_id);

alter table public.reviews enable row level security;

-- Anyone may read reviews; anyone may add one; nobody may edit or delete
-- through the anon API (moderation happens in the Supabase dashboard).
create policy "reviews are public" on public.reviews
  for select using (true);

create policy "anyone can add a review" on public.reviews
  for insert with check (true);

-- ─── Aggregates ─────────────────────────────────────────────────────────
create or replace view public.venue_stats as
select
  venue_id,
  round(avg(rating)::numeric, 1) as avg_rating,
  count(rating)                  as rating_count,
  count(*)                       as review_count,
  count(*) filter (where halal_signal = 'confirmed') as halal_confirmed_count,
  count(*) filter (where halal_signal = 'not_halal') as not_halal_count
from public.reviews
group by venue_id;

grant select on public.venue_stats to anon;

-- ─── Restaurant submissions ─────────────────────────────────────────────
create table if not exists public.submissions (
  id          uuid primary key default gen_random_uuid(),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  name        text not null,
  address     text not null,
  city        text not null,
  country     text not null check (country in ('DE', 'NL', 'BE', 'AT', 'CH')),
  lat         double precision,
  lng         double precision,
  cuisine     text[] default '{}',
  certification_type      text check (certification_type in ('certified', 'self-certified', 'halal-options')),
  certification_authority text,
  certification_source    text,
  phone       text,
  website     text,
  notes       text check (char_length(notes) <= 2000),
  created_at  timestamptz not null default now()
);

alter table public.submissions enable row level security;

-- The public can submit, and can read ONLY approved entries — pending and
-- rejected rows stay invisible until a moderator approves them in the
-- dashboard. Approved entries appear in the app as restaurants.
create policy "anyone can submit" on public.submissions
  for insert with check (true);

create policy "approved submissions are public" on public.submissions
  for select using (status = 'approved');

-- ─── Storage ────────────────────────────────────────────────────────────
-- The "public" toggle on the venue-photos bucket only covers reads;
-- uploads need an explicit policy (uploads only — no overwrite/delete).
create policy "anyone can upload venue photos"
  on storage.objects for insert
  with check (bucket_id = 'venue-photos');
