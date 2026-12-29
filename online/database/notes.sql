-- Notes: how flights go and what breaks, for Chris's page at /stats/. Runs after schema.sql and is safe to run again.
-- Nothing here says who played: no player id, name or internet address, and nothing that links one visit or flight to another.
-- Anyone can send notes, so nothing in them is trusted: every field is checked, and each day has a limit so a flood can't fill the database.
-- Notes older than 90 days are deleted by the first note of each day.

create table if not exists send_it.flights (
  id uuid primary key, at timestamptz not null default now(), until timestamptz not null default now(),
  version text, device text not null, app boolean not null, own boolean not null,        -- own: from a phone Chris marked as Chris's own
  level text not null, length text not null, wing text, motor text, controls text, restarted boolean not null, together boolean not null,
  before int not null, nth int not null,                                                  -- flights flown on this device before, and which flight of this visit it is
  ended text not null check (ended in ('flying', 'left', 'quit', 'crashed', 'finished')), -- flying: started, and nothing heard since
  why text, place int, seconds int, score int, landing text, fps int, slow real, step int not null default 0   -- step: which note about this flight it was, since notes can swap places on the way. place: how far along the course, 0 to 100. slow: share of frames over a twentieth of a second
);
create index if not exists flights_at on send_it.flights (at);
create table if not exists send_it.visits (
  id bigint generated always as identity primary key, at timestamptz not null default now(),
  version text, device text not null, browser text, app boolean not null, own boolean not null, came text not null, fresh boolean not null, ms int
);
create index if not exists visits_at on send_it.visits (at);
-- One row per problem and version, however often it happens
create table if not exists send_it.errors (
  key text primary key, first timestamptz not null default now(), latest timestamptz not null default now(), times int not null default 1,
  version text, what text not null, stack text, place text, devices text[] not null default '{}'
);
create table if not exists send_it.note_days (day date primary key, flights int not null default 0, visits int not null default 0, errors int not null default 0);
-- Whose account may read them
create table if not exists send_it.watchers (id uuid primary key references auth.users (id) on delete cascade);
alter table send_it.flights enable row level security;
alter table send_it.visits enable row level security;
alter table send_it.errors enable row level security;
alter table send_it.note_days enable row level security;
alter table send_it.watchers enable row level security;

-- Short plain text, or null
create or replace function send_it.word(p jsonb, k text, most int default 24) returns text language sql immutable set search_path = ''
  as $$ select case when jsonb_typeof(p -> k) = 'string' then nullif(left(regexp_replace(p ->> k, '[^A-Za-z0-9 ._:-]', '', 'g'), most), '') end $$;
create or replace function send_it.num(p jsonb, k text, most int) returns int language sql immutable set search_path = ''
  as $$ select case when jsonb_typeof(p -> k) = 'number' then greatest(0, least(most, (p ->> k)::numeric))::int end $$;
create or replace function send_it.yes(p jsonb, k text) returns boolean language sql immutable set search_path = '' as $$ select coalesce(p -> k = 'true'::jsonb, false) $$;

create or replace function public.note(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'utc')::date; kind text := send_it.word(p, 'kind'); n int; d text := coalesce(send_it.word(p, 'device'), 'Other'); v text := send_it.word(p, 'version'); k text; f uuid; t text; s text; e text;
begin
  if p is null or length(p::text) > 3000 or kind is null or kind not in ('flight', 'visit', 'error') then raise exception 'bad note' using errcode = '22023'; end if;
  if kind = 'flight' then
    if coalesce(p ->> 'id', '') !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then raise exception 'bad note' using errcode = '22023'; end if;
    f := (p ->> 'id')::uuid; e := send_it.word(p, 'ended');
    if e is null or e not in ('flying', 'left', 'quit', 'crashed', 'finished') then raise exception 'bad note' using errcode = '22023'; end if;
    -- The same flight again: how it stands now. A note that was overtaken by a later one is ignored.
    update send_it.flights set until = now(), ended = e, why = send_it.word(p, 'why'), place = send_it.num(p, 'at', 100), seconds = send_it.num(p, 'seconds', 7200), score = send_it.num(p, 'score', 99999), step = send_it.num(p, 'step', 1000),
      landing = send_it.word(p, 'landing', 12), fps = send_it.num(p, 'fps', 240), slow = send_it.num(p, 'slow', 100), controls = coalesce(send_it.word(p, 'controls', 8), controls)
      where id = f and at > now() - interval '1 day' and coalesce(send_it.num(p, 'step', 1000), 0) > step;
    if found or exists (select 1 from send_it.flights where id = f) then return; end if;
  end if;
  insert into send_it.note_days as c (day, flights, visits, errors) values (today, (kind = 'flight')::int, (kind = 'visit')::int, (kind = 'error')::int)
    on conflict (day) do update set flights = c.flights + excluded.flights, visits = c.visits + excluded.visits, errors = c.errors + excluded.errors
    returning case kind when 'flight' then flights when 'visit' then visits else errors end into n;
  if n = 1 then
    delete from send_it.flights where at < now() - interval '90 days'; delete from send_it.visits where at < now() - interval '90 days'; delete from send_it.errors where latest < now() - interval '90 days';
  end if;
  if n > (case kind when 'error' then 2000 else 6000 end) then return; end if;   -- full for today: counted above, but not kept
  if kind = 'visit' then
    insert into send_it.visits (version, device, browser, app, own, came, fresh, ms) values (v, d, send_it.word(p, 'browser'), send_it.yes(p, 'app'), send_it.yes(p, 'own'), coalesce(send_it.word(p, 'from', 8), 'direct'), send_it.yes(p, 'fresh'), send_it.num(p, 'ms', 600000));
  elsif kind = 'flight' then
    if send_it.word(p, 'level') is null or (send_it.word(p, 'level') <> 'practice' and not exists (select 1 from send_it.levels where id = p ->> 'level')) then return; end if;
    insert into send_it.flights as flights (id, version, device, app, own, level, length, wing, motor, controls, restarted, together, before, nth, ended, why, place, seconds, score, landing, fps, slow, step)
      values (f, v, d, send_it.yes(p, 'app'), send_it.yes(p, 'own'), send_it.word(p, 'level'), coalesce(send_it.word(p, 'length', 8), 'classic'), send_it.word(p, 'wing'), send_it.word(p, 'motor'), send_it.word(p, 'controls', 8), send_it.yes(p, 'restarted'), send_it.yes(p, 'group'),
        coalesce(send_it.num(p, 'before', 100000), 0), coalesce(send_it.num(p, 'nth', 1000), 1), e, send_it.word(p, 'why'), send_it.num(p, 'at', 100), send_it.num(p, 'seconds', 7200), send_it.num(p, 'score', 99999), send_it.word(p, 'landing', 12), send_it.num(p, 'fps', 240), send_it.num(p, 'slow', 100), coalesce(send_it.num(p, 'step', 1000), 0))
      -- its first two notes can also land in the very same moment
      on conflict (id) do update set until = now(), ended = excluded.ended, why = excluded.why, place = excluded.place, seconds = excluded.seconds, score = excluded.score, landing = excluded.landing, fps = excluded.fps, slow = excluded.slow, step = excluded.step where excluded.step > flights.step;
  else
    -- The game already takes out links, codes and addresses; this is a second look
    t := left(regexp_replace(coalesce(p ->> 'what', ''), '[^\s@/]+@[^\s@/]+', '…', 'g'), 200); s := left(regexp_replace(coalesce(p ->> 'stack', ''), '[^\s@/]+@[^\s@/]+\.[a-z]+', '…', 'g'), 700);
    if t = '' then return; end if; k := md5(coalesce(v, '') || t || split_part(s, E'\n', 1));
    if (select count(*) from send_it.errors) >= 1000 and not exists (select 1 from send_it.errors where key = k) then return; end if;
    insert into send_it.errors as x (key, version, what, stack, place, devices) values (k, v, t, s, send_it.word(p, 'where', 40), array[d || coalesce(', ' || send_it.word(p, 'browser'), '')])
      on conflict (key) do update set latest = now(), times = x.times + 1, devices = case when excluded.devices <@ x.devices or cardinality(x.devices) >= 8 then x.devices else x.devices || excluded.devices end;
  end if;
end $$;

-- Everything the page shows, for the last so many days, in the viewer's time zone. p_own: count the phones marked as Chris's own too.
create or replace function public.stats(p_days int default 7, p_own boolean default false, p_zone text default 'America/New_York') returns json language plpgsql stable security definer set search_path = '' as $$
declare days int := greatest(1, least(90, coalesce(p_days, 7))); start timestamptz; r json;
begin
  if not exists (select 1 from send_it.watchers where id = auth.uid()) then raise exception 'not yours to see' using errcode = '42501'; end if;
  start := (date_trunc('day', now() at time zone p_zone) - make_interval(days => days - 1)) at time zone p_zone;
  with f as (select *, case when ended = 'flying' and until > now() - interval '15 minutes' then 'now' when ended = 'flying' then 'vanished' else ended end how from send_it.flights where at >= start and (p_own or not own)),
    v as (select * from send_it.visits where at >= start and (p_own or not own)),
    real as (select * from f where how <> 'now' and not restarted)
  select json_build_object(
    'visits', (select count(*) from v), 'fresh', (select count(*) from v where fresh), 'visits_flown', (select count(*) from f where nth = 1),
    'flights', (select count(*) from f), 'finished', (select count(*) from f where how = 'finished'), 'crashed', (select count(*) from f where how = 'crashed'), 'stopped', (select count(*) from f where how in ('quit', 'left')), 'vanished', (select count(*) from f where how = 'vanished'), 'now', (select count(*) from f where how = 'now'),
    'minutes', (select coalesce(sum(seconds), 0) / 60 from f), 'since', (select min(at) from send_it.visits),
    'first', (select json_build_object('flights', count(*), 'finished', count(*) filter (where how = 'finished'), 'crashed', count(*) filter (where how = 'crashed'), 'again', (select count(*) from f where before = 1)) from f where before = 0),
    'days', (select json_agg(json_build_object('day', d::date, 'visits', (select count(*) from v where (v.at at time zone p_zone)::date = d::date), 'flights', (select count(*) from f where (f.at at time zone p_zone)::date = d::date), 'finished', (select count(*) from f where how = 'finished' and (f.at at time zone p_zone)::date = d::date)) order by d) from generate_series((start at time zone p_zone)::date, (now() at time zone p_zone)::date, interval '1 day') d),
    'levels', (select coalesce(json_agg(q), '[]') from (select level, length, count(*) flights, count(*) filter (where how = 'finished') finished, count(*) filter (where how = 'crashed') crashed, count(*) filter (where how in ('quit', 'left', 'vanished')) stopped,
      percentile_disc(0.5) within group (order by score) filter (where how = 'finished') score, percentile_disc(0.5) within group (order by seconds) filter (where how = 'finished') seconds, round(avg(fps)) fps, count(*) filter (where how = 'finished' and landing = 'crash') belly from real group by 1, 2) q),
    'crashes', (select coalesce(json_agg(q), '[]') from (select level, length, why, place, count(*) n from f where how = 'crashed' and why is not null group by 1, 2, 3, 4) q),
    'stops', (select coalesce(json_agg(q), '[]') from (select level, length, place, count(*) n from f where how in ('quit', 'left') group by 1, 2, 3) q),
    'devices', (select coalesce(json_agg(q order by q.flights desc), '[]') from (select device || case when app then ' app' else '' end device, count(*) flights, count(*) filter (where how = 'finished') finished, count(*) filter (where how = 'vanished') vanished, round(avg(fps)) fps, round(avg(slow)::numeric, 1) slow, (select round(percentile_cont(0.5) within group (order by ms)) from v where v.device = f.device and v.app = f.app) ms from f group by f.device, f.app) q),
    'controls', (select coalesce(json_agg(q order by q.flights desc), '[]') from (select coalesce(controls, 'unknown') controls, count(*) flights, count(*) filter (where how = 'finished') finished from real group by 1) q),
    'wings', (select coalesce(json_agg(q order by q.flights desc), '[]') from (select coalesce(wing, 'unknown') wing, count(*) flights, count(*) filter (where how = 'finished') finished from real group by 1) q),
    'came', (select coalesce(json_agg(q order by q.n desc), '[]') from (select came, count(*) n from v group by 1) q),
    'errors', (select coalesce(json_agg(q order by q.latest desc), '[]') from (select * from send_it.errors where latest >= start order by latest desc limit 50) q),
    'recent', (select coalesce(json_agg(q order by q.at desc), '[]') from (select at, device, app, own, level, length, wing, controls, before, how, why, place, seconds, score, landing, restarted, together, fps from f order by at desc limit 40) q),
    'full', (select coalesce(json_agg(day), '[]') from send_it.note_days where day >= start::date and (flights > 6000 or visits > 6000 or errors > 2000))
  ) into r;
  return r;
end $$;

revoke all on all tables in schema send_it from public, anon, authenticated;
revoke all on function send_it.word(jsonb, text, int), send_it.num(jsonb, text, int), send_it.yes(jsonb, text) from public;
revoke all on function public.note(jsonb), public.stats(int, boolean, text) from public, anon, authenticated;
grant execute on function public.note(jsonb) to anon, authenticated;
grant execute on function public.stats(int, boolean, text) to authenticated;
notify pgrst, 'reload schema';
