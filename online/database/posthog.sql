-- Copies the notes about flights and errors to PostHog. Runs after notes.sql and is safe to run again.
-- The game itself never talks to PostHog: this database does, every five minutes, so PostHog sees no player's internet address, and nothing it could follow a player by.
-- Every visit, flight and error gets a random number of its own. PostHog's "users" and "persons" therefore count events, not people.
-- Off until the row in send_it.posthog says where to. To start:  insert into send_it.posthog (url, token) values ('https://us.i.posthog.com', 'phc_...');
-- To stop:  delete from send_it.posthog;     Say in account/privacy.html what goes there before adding anything.

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

create table if not exists send_it.posthog (one boolean primary key default true check (one), url text not null, token text not null, app boolean not null default false, since timestamptz not null default now());   -- app: notes from the iPhone app too. The app's Privacy link opens the website's page, which names PostHog.
create table if not exists send_it.outbox (id uuid primary key default gen_random_uuid(), event jsonb not null, made timestamptz not null default now(), request bigint, asked timestamptz, tries int not null default 0);
alter table send_it.posthog enable row level security;
alter table send_it.outbox enable row level security;
alter table send_it.flights add column if not exists sent boolean not null default false;
alter table send_it.visits add column if not exists sent boolean not null default false;
alter table send_it.errors add column if not exists sent int not null default 0;   -- how many of its times have been copied

-- 'at begin (/game.js:45:12)' or, on iPhones, 'begin@/game.js:45:12', as PostHog wants it
create or replace function send_it.frames(p text) returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('platform', 'custom', 'lang', 'javascript', 'resolved', true, 'in_app', m[2] !~ 'three\.min', 'function', coalesce(nullif(btrim(m[1]), ''), '?'), 'filename', m[2], 'lineno', left(m[3], 7)::int, 'colno', left(m[4], 7)::int) order by n desc), '[]')
  from (select n, regexp_match(line, '^(?:at )?(.*?)[ @]*\(?(/[^ ():@]*):(\d+):(\d+)\)?$') m from regexp_split_to_table(coalesce(p, ''), E'\n') with ordinality s (line, n)) q where m is not null $$;

create or replace function send_it.to_posthog() returns void language plpgsql security definer set search_path = '' as $$
declare to_ send_it.posthog; ids uuid[]; body jsonb;
begin
  select * into to_ from send_it.posthog; if not found then return; end if;
  if not pg_try_advisory_xact_lock(hashtext('to_posthog')) then return; end if;

  -- What arrived since last time. A flight waits until it's over, or silent for half an hour: a player who left may come back.
  with q as (update send_it.flights f set sent = true where not sent and at >= to_.since and (to_.app or not app) and until < now() - case when ended in ('crashed', 'finished', 'quit') then interval '2 minutes' else interval '30 minutes' end returning f.*)
  insert into send_it.outbox (event) select jsonb_build_object('event', 'flight ended', 'timestamp', until, 'properties', jsonb_build_object('how', case ended when 'flying' then 'vanished' else ended end, 'level', level, 'length', length, 'wing', wing, 'motor', motor, 'controls', controls, 'hit', why, 'percent_flown', place, 'seconds', seconds, 'score', score, 'landing', landing,
    'fps', fps, 'slow_frames_percent', slow, 'flights_before', before, 'flight_of_visit', nth, 'first_flight', before = 0, 'restarted', restarted, 'group_flight', together, 'device', device, 'app', app, 'own', own, 'game_version', version)) from q;
  with q as (update send_it.visits v set sent = true where not sent and at >= to_.since and (to_.app or not app) returning v.*)
  insert into send_it.outbox (event) select jsonb_build_object('event', 'game opened', 'timestamp', at, 'properties', jsonb_build_object('came_from', came, 'never_flown', fresh, 'load_ms', ms, 'device', device, 'browser', browser, 'app', app, 'own', own, 'game_version', version)) from q;
  -- An error is one row with a count, so each new time is one event, twenty a round at most. In the app the browser is always 'Other'.
  with old as (select key, sent from send_it.errors where latest >= to_.since and sent < times and (to_.app or not exists (select 1 from unnest(devices) d where d ~ '^i(Phone|Pad), Other')) for update),
    q as (update send_it.errors e set sent = e.times from old where old.key = e.key returning e.*, old.sent as had)
  insert into send_it.outbox (event) select jsonb_build_object('event', '$exception', 'timestamp', latest, 'properties', jsonb_build_object(
      '$exception_fingerprint', md5(what || split_part(coalesce(stack, ''), E'\n', 1)), '$exception_level', 'error', 'where', place, 'device', devices[cardinality(devices)], 'game_version', version,
      '$exception_list', jsonb_build_array(jsonb_build_object('type', coalesce((regexp_match(what, '^(\w*(?:Error|Exception)): '))[1], 'Error'), 'value', regexp_replace(what, '^\w*(?:Error|Exception): ', ''),
        'mechanism', jsonb_build_object('handled', false, 'synthetic', false), 'stacktrace', jsonb_build_object('type', 'raw', 'frames', send_it.frames(stack))))))
    from q, generate_series(1, least(20, times - had));

  -- What PostHog took is done with. What it didn't take, or never answered, goes again: the same number, so it can't count twice.
  delete from send_it.outbox o using net._http_response r where r.id = o.request and r.status_code between 200 and 299;
  update send_it.outbox o set request = null from net._http_response r where r.id = o.request;
  update send_it.outbox set request = null where asked < now() - interval '20 minutes';
  delete from send_it.outbox where tries >= 30 or made < now() - interval '3 days';

  select array_agg(id), jsonb_agg(event || jsonb_build_object('uuid', id, 'properties', event -> 'properties' || jsonb_build_object('distinct_id', id, '$process_person_profile', false, '$geoip_disable', true, '$lib', 'send-it-database')))
    into ids, body from (select id, event from send_it.outbox where request is null order by made limit 500) q;
  if ids is null then return; end if;
  update send_it.outbox set request = net.http_post(url := to_.url || '/batch/', body := jsonb_build_object('api_key', to_.token, 'batch', body), timeout_milliseconds := 15000), asked = now(), tries = tries + 1 where id = ids[1];
  update send_it.outbox set request = (select request from send_it.outbox where id = ids[1]), asked = now(), tries = tries + 1 where id = any (ids[2:]);
end $$;

revoke all on send_it.posthog, send_it.outbox from public, anon, authenticated;
revoke all on function send_it.frames(text), send_it.to_posthog() from public, anon, authenticated;
select cron.schedule('to-posthog', '*/5 * * * *', 'select send_it.to_posthog()');
select cron.schedule('tidy-cron', '17 9 * * *', $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$);
