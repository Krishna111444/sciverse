-- ============================================================
-- SciVerse — Supabase schema
-- Run this in the Supabase SQL editor (or `supabase db push`).
-- Tables: profiles, subscriptions, school_licenses, school_members,
--         progress, streaks  + leaderboard view + RLS policies.
-- ============================================================

-- ── PROFILES ────────────────────────────────────────────────
-- One row per auth user, created automatically by trigger.
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text unique,
  display_name text,
  avatar      text default 'microbe',          -- avatar key rendered client-side
  xp          bigint not null default 0,       -- global XP across all games
  created_at  timestamptz not null default now()
);

-- ── SUBSCRIPTIONS (individual Pro, managed by Stripe webhook) ─
create table public.subscriptions (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null unique references public.profiles (id) on delete cascade,
  stripe_customer_id     text not null,
  stripe_subscription_id text not null unique,
  status                 text not null,        -- active | trialing | past_due | canceled | ...
  price_id               text not null,
  current_period_end     timestamptz,
  updated_at             timestamptz not null default now()
);

-- ── SCHOOL LICENSES (one row per classroom license) ──────────
create table public.school_licenses (
  id                     uuid primary key default gen_random_uuid(),
  school_name            text not null,
  teacher_id             uuid not null references public.profiles (id),
  stripe_customer_id     text,
  stripe_subscription_id text unique,
  status                 text not null default 'active',
  seats                  int not null default 40,
  join_code              text not null unique default upper(substring(md5(random()::text) for 6)),
  expires_at             timestamptz,
  created_at             timestamptz not null default now()
);

-- ── SCHOOL MEMBERS (students who joined via join_code) ───────
create table public.school_members (
  license_id  uuid not null references public.school_licenses (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  joined_at   timestamptz not null default now(),
  primary key (license_id, user_id)
);

-- ── PROGRESS (per user, per game, per level) ─────────────────
create table public.progress (
  user_id      uuid not null references public.profiles (id) on delete cascade,
  game         text not null check (game in ('cell-siege', 'neuro-quest', 'evolab', 'atom-dash')),
  level        int  not null,
  stars        int  not null default 0 check (stars between 0 and 3),
  best_score   bigint not null default 0,
  completed_at timestamptz,
  updated_at   timestamptz not null default now(),
  primary key (user_id, game, level)
);

-- ── STREAKS (daily play streak, one row per user) ────────────
create table public.streaks (
  user_id        uuid primary key references public.profiles (id) on delete cascade,
  current_streak int not null default 0,
  longest_streak int not null default 0,
  last_played_on date
);

-- ── LEADERBOARD (global, read-only view) ─────────────────────
create view public.leaderboard as
  select p.id, p.username, p.display_name, p.avatar, p.xp,
         rank() over (order by p.xp desc) as rank
  from public.profiles p
  where p.username is not null
  order by p.xp desc
  limit 100;

-- ── AUTO-CREATE profile + streak row on signup ───────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', 'Explorer'));
  insert into public.streaks (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── STREAK UPDATE RPC (called from the client once per session) ─
create or replace function public.touch_streak()
returns table (current_streak int, longest_streak int)
language plpgsql security definer set search_path = public
as $$
declare s public.streaks%rowtype;
begin
  select * into s from public.streaks where user_id = auth.uid() for update;

  if s.last_played_on = current_date then
    null; -- already counted today
  elsif s.last_played_on = current_date - 1 then
    s.current_streak := s.current_streak + 1;
  else
    s.current_streak := 1;
  end if;

  s.longest_streak := greatest(s.longest_streak, s.current_streak);

  update public.streaks
  set current_streak = s.current_streak,
      longest_streak = s.longest_streak,
      last_played_on = current_date
  where user_id = auth.uid();

  return query select s.current_streak, s.longest_streak;
end;
$$;

-- ── RECORD RESULT RPC (atomic: upsert progress + award XP) ───
-- Called from the game client when a level is won.
create or replace function public.record_result(
  p_game text, p_level int, p_stars int, p_score bigint, p_xp bigint
)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.progress (user_id, game, level, stars, best_score, completed_at)
  values (auth.uid(), p_game, p_level, p_stars, p_score, now())
  on conflict (user_id, game, level) do update
    set stars        = greatest(public.progress.stars, excluded.stars),
        best_score   = greatest(public.progress.best_score, excluded.best_score),
        completed_at = now();

  update public.profiles set xp = xp + p_xp where id = auth.uid();
end;
$$;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.profiles        enable row level security;
alter table public.subscriptions   enable row level security;
alter table public.school_licenses enable row level security;
alter table public.school_members  enable row level security;
alter table public.progress        enable row level security;
alter table public.streaks         enable row level security;

-- profiles: everyone can read (leaderboard/avatars), only owner can edit
create policy "profiles are public"      on public.profiles for select using (true);
create policy "update own profile"       on public.profiles for update using (auth.uid() = id);

-- subscriptions: owner read-only; writes come from the service-role webhook
create policy "read own subscription"    on public.subscriptions for select using (auth.uid() = user_id);

-- school_licenses: the teacher owns the license
create policy "teacher reads own license"  on public.school_licenses for select using (auth.uid() = teacher_id);
create policy "teacher updates own license" on public.school_licenses for update using (auth.uid() = teacher_id);

-- school_members: student sees own membership; teacher sees the whole class
create policy "read own membership" on public.school_members for select
  using (auth.uid() = user_id
     or auth.uid() = (select teacher_id from public.school_licenses l where l.id = license_id));
create policy "student joins class" on public.school_members for insert
  with check (auth.uid() = user_id);

-- progress: owner read/write; teacher can read their students' progress
create policy "read own or class progress" on public.progress for select
  using (auth.uid() = user_id
     or exists (
        select 1 from public.school_members m
        join public.school_licenses l on l.id = m.license_id
        where m.user_id = progress.user_id and l.teacher_id = auth.uid()));
create policy "write own progress"  on public.progress for insert with check (auth.uid() = user_id);
create policy "update own progress" on public.progress for update using (auth.uid() = user_id);

-- streaks: owner only (writes go through touch_streak RPC)
create policy "read own streak" on public.streaks for select using (auth.uid() = user_id);
