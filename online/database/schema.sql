-- Send It: players, scores and leaderboards. Runs in Supabase's SQL Editor, with levels.sql after it
-- (send-it-database.sql is both in one). Safe to run again after a change: it never deletes players or scores.
--
-- The tables live in their own schema that the internet can't reach. The game can only call the functions at the bottom,
-- which check everything before they write.

create schema if not exists send_it;
revoke all on schema send_it from public;

create table if not exists send_it.players (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default 'Pilot',
  avatar text not null default '', helmet text not null default '', suit text not null default '',
  progress jsonb not null default '{}',
  hidden boolean not null default false,          -- set to true to take a cheater off the boards; only they still see themselves
  posts int not null default 0, posts_from timestamptz not null default now(),   -- counts posts in the current hour
  created_at timestamptz not null default now()
);

-- What a believable flight looks like on each level. levels.sql fills this in from the game itself.
-- base: every diamond and ring, plus slack. par: seconds that still earn a time bonus. fastest: quickest possible finish.
create table if not exists send_it.levels (id text primary key, base int not null, par int not null, fastest int not null);
alter table send_it.levels add column if not exists overall boolean not null default true;   -- false for short and cross-country lengths: their own boards, but not in the overall ranking
create table if not exists send_it.gear (kind text not null check (kind in ('wing', 'motor')), id text not null, primary key (kind, id));

-- One row per player, level, wing, motor and week: the best flight. All-time boards take the best week.
-- The daily flight is one level called 'daily', and its rows keep the day in week.
create table if not exists send_it.bests (
  player uuid not null references send_it.players (id) on delete cascade,
  level text not null references send_it.levels (id), wing text not null, week date not null,
  motor text not null, score int not null, seconds real not null, at timestamptz not null default now(),
  constraint bests_pkey primary key (player, level, wing, motor, week)
);
alter table send_it.bests drop constraint if exists bests_pkey, add constraint bests_pkey primary key (player, level, wing, motor, week);   -- the motor joined the key later
create index if not exists bests_board on send_it.bests (level, week);

-- Names can't contain these. whole = only as a word of its own, because it also hides inside real names. names.sql fills this in and says how they're matched.
create table if not exists send_it.blocked_words (word text primary key, whole boolean not null default false);

-- Friends. code goes in a player's share link, and whoever signs in with it becomes a friend at once. tag is the handle the game uses for
-- someone found by name or on a board: it can only ask. Neither says who the player is, and codes are never shown to anyone else.
create or replace function send_it.handle() returns text language sql volatile set search_path = '' as $$ select left(replace(gen_random_uuid()::text, '-', ''), 12) $$;
alter table send_it.players add column if not exists code text not null default send_it.handle(), add column if not exists tag text not null default send_it.handle(),
  add column if not exists findable boolean not null default true,       -- false: doesn't come up when others search by name
  add column if not exists looks int not null default 0, add column if not exists looks_from timestamptz not null default now();   -- counts searches, asks and links used in the current hour
create unique index if not exists players_code on send_it.players (code);
create unique index if not exists players_tag on send_it.players (tag);
-- One row per pair, the smaller id first. by: who asked, or who said no. After a no, only the one who said it can start again.
create table if not exists send_it.friendships (
  a uuid not null references send_it.players (id) on delete cascade, b uuid not null references send_it.players (id) on delete cascade,
  state text not null check (state in ('asked', 'friends', 'no')), by uuid not null, at timestamptz not null default now(),
  primary key (a, b), check (a < b)
);
create index if not exists friendships_b on send_it.friendships (b);

-- Who has blocked whom. safety.sql has the functions; the boards and friends below check it.
create table if not exists send_it.blocks (
  who uuid not null references send_it.players (id) on delete cascade, them uuid not null references send_it.players (id) on delete cascade, at timestamptz not null default now(),
  primary key (who, them), check (who <> them)
);
create index if not exists blocks_them on send_it.blocks (them);
alter table send_it.players add column if not exists suspended boolean not null default false,   -- after a report: hidden, no friends, no name of their own
  add column if not exists refused text[] not null default '{}';                                  -- names Chris took down, as send_it.bare() writes them

-- No rules are added on purpose: with this on, nothing gets in except through the functions below.
alter table send_it.players enable row level security;
alter table send_it.levels enable row level security;
alter table send_it.gear enable row level security;
alter table send_it.bests enable row level security;
alter table send_it.blocked_words enable row level security;
alter table send_it.friendships enable row level security;
alter table send_it.blocks enable row level security;

-- Weeks start Monday at midnight UTC.
create or replace function send_it.this_week() returns date language sql stable set search_path = ''
  as $$ select date_trunc('week', now() at time zone 'utc')::date $$;

-- send_it.clean_name(raw, who), used below, tidies and checks a name. It lives in names.sql, which runs after this file.

create or replace function send_it.need_user() returns uuid language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'signed out' using errcode = '28000'; end if;
  return auth.uid();
end $$;

-- The signed-in player, or null before the first save.
create or replace function public.my_player() returns json language sql stable security definer set search_path = '' as $$
  select json_build_object('name', name, 'avatar', avatar, 'helmet', helmet, 'suit', suit, 'progress', progress)
  from send_it.players where id = send_it.need_user()
$$;

create or replace function public.save_player(p_name text, p_avatar text, p_helmet text, p_suit text, p_progress jsonb) returns json
language plpgsql security definer set search_path = '' as $$
declare me uuid := send_it.need_user(); n text := send_it.clean_name(p_name, me);
begin
  if exists (select 1 from send_it.players where id = me and (suspended or send_it.bare(n) = any (refused))) then n := send_it.clean_name('', me); end if;
  if coalesce(p_avatar, '') !~ '^[a-z0-9_-]{0,24}$' or coalesce(p_helmet, '') !~ '^(#[0-9a-fA-F]{6})?$' or coalesce(p_suit, '') !~ '^(#[0-9a-fA-F]{6})?$'
    or jsonb_typeof(coalesce(p_progress, '{}')) <> 'object' or length(coalesce(p_progress, '{}')::text) > 8000 then
    raise exception 'bad player' using errcode = '22023';
  end if;
  insert into send_it.players as p (id, name, avatar, helmet, suit, progress)
    values (me, n, coalesce(p_avatar, ''), coalesce(p_helmet, ''), coalesce(p_suit, ''), coalesce(p_progress, '{}'))
    on conflict (id) do update set name = excluded.name, avatar = excluded.avatar, helmet = excluded.helmet, suit = excluded.suit, progress = excluded.progress;
  return public.my_player();
end $$;

-- Post a finished flight. Refuses scores the level can't give, finishes that are too fast, and floods.
-- The daily flight also needs its day (the player's own date, so a day either side of UTC, and two more for flights held up offline).
drop function if exists public.post_score(text, text, text, int, real);
create or replace function public.post_score(p_level text, p_wing text, p_motor text, p_score int, p_seconds real, p_day date default null) returns json
language plpgsql security definer set search_path = '' as $$
declare me uuid := send_it.need_user(); l send_it.levels; n int; this date := send_it.this_week(); today date := (now() at time zone 'utc')::date;
begin
  if p_level = 'daily' then
    if p_day is null or p_day not between today - 3 and today + 1 then raise exception 'not a day to post for' using errcode = '22023'; end if;
    this := p_day;
  else p_day := null; end if;
  select * into l from send_it.levels where id = p_level;
  if l.id is null or not exists (select 1 from send_it.gear where kind = 'wing' and id = p_wing) or not exists (select 1 from send_it.gear where kind = 'motor' and id = p_motor) then
    raise exception 'unknown level or gear' using errcode = 'P0002';
  end if;
  -- 25 a second covers dragging your feet the whole way
  if p_score is null or p_seconds is null or not (p_seconds between l.fastest and 3600) or p_score < 0
    or p_score > l.base + greatest(0, l.par - p_seconds) * 10 + p_seconds * 25 then
    raise exception 'score not possible' using errcode = '22023';
  end if;
  insert into send_it.players (id, name) values (me, send_it.clean_name('', me)) on conflict do nothing;
  update send_it.players set posts = case when posts_from < now() - interval '1 hour' then 1 else posts + 1 end,
    posts_from = case when posts_from < now() - interval '1 hour' then now() else posts_from end where id = me returning posts into n;
  if n > 60 then raise exception 'too many scores, try later' using errcode = '53400'; end if;
  insert into send_it.bests as b (player, level, wing, week, motor, score, seconds) values (me, p_level, p_wing, this, p_motor, p_score, p_seconds)
    on conflict (player, level, wing, motor, week) do update set score = excluded.score, seconds = excluded.seconds, at = now()
    where (excluded.score, -excluded.seconds) > (b.score, -b.seconds);
  return json_build_object('week', public.board(p_level, p_week => true, p_rows => 0, p_day => p_day), 'all', public.board(p_level, p_week => false, p_rows => 0, p_day => p_day));
end $$;

-- How two players stand, as the first one may see it: 'friends', 'asked' (I asked), 'asking' (they asked me) or null.
-- Someone turned down still sees 'asked', so nobody is told they were refused.
create or replace function send_it.tie(me uuid, them uuid) returns text language sql stable set search_path = '' as $$
  select case when state = 'friends' then 'friends' when state = 'asked' then case when by = me then 'asked' else 'asking' end when by <> me then 'asked' end
  from send_it.friendships where a = least(me, them) and b = greatest(me, them)
$$;

-- Someone the signed-in player blocked is left out of the rows, and the other places keep their numbers.
-- A leaderboard. p_level null = overall: each player's best on every level, added up. p_wing and p_motor null = any. p_day: which daily flight. p_friends: only the signed-in player and their friends.
-- Returns { players, rows: [{ rank, name, avatar, helmet, suit, score, seconds, wing, motor, levels, me, tag, tie }], me, next }. next is whoever is one place above you.
drop function if exists public.board(text, text, boolean, int);
drop function if exists public.board(text, text, boolean, int, text);
drop function if exists public.board(text, text, boolean, int, text, date);
create or replace function public.board(p_level text default null, p_wing text default null, p_week boolean default true, p_rows int default 50, p_motor text default null, p_day date default null, p_friends boolean default false) returns json
language sql stable security definer set search_path = '' as $$
  with best as (       -- each player's best flight on each level
    select distinct on (b.player, b.level) b.* from send_it.bests b join send_it.players p on p.id = b.player join send_it.levels l on l.id = b.level
    where (case when p_level is null then l.overall else b.level = p_level end) and (p_wing is null or b.wing = p_wing) and (p_motor is null or b.motor = p_motor) and (case when p_day is not null then b.week = p_day else not p_week or b.week = send_it.this_week() end)
      and (not p.hidden or p.id = auth.uid())
      and (not coalesce(p_friends, false) or p.id = auth.uid() or exists (select 1 from send_it.friendships f where f.a = least(p.id, auth.uid()) and f.b = greatest(p.id, auth.uid()) and f.state = 'friends'))
    order by b.player, b.level, b.score desc, b.seconds, b.at
  ), total as (
    select player, sum(score)::int score, sum(seconds)::real seconds, count(*)::int levels, max(at) at,
      case when p_level is not null then max(wing) end wing, case when p_level is not null then max(motor) end motor
    from best group by player
  ), ranked as (
    select row_number() over (order by t.score desc, t.seconds, t.at, t.player) rank, p.name, p.avatar, p.helmet, p.suit, t.score, t.seconds, t.wing, t.motor, t.levels,
      coalesce(p.id = auth.uid(), false) me, p.id, p.tag
    from total t join send_it.players p on p.id = t.player
  ), shown as (     -- ties are only looked up for the rows that go out
    select rank, name, avatar, helmet, suit, score, seconds, wing, motor, levels, me, case when auth.uid() is not null and not me then tag end tag, case when auth.uid() is not null and not me then send_it.tie(auth.uid(), id) end tie
    from ranked where (me or not exists (select 1 from send_it.blocks x where x.who = auth.uid() and x.them = ranked.id)) and (me or rank <= least(greatest(coalesce(p_rows, 50), 0), 100))
  )
  select json_build_object('players', (select count(*) from ranked),
    'rows', coalesce((select json_agg(r order by r.rank) from shown r where r.rank <= least(greatest(coalesce(p_rows, 50), 0), 100)), '[]'),
    'me', (select row_to_json(r) from shown r where r.me),
    'next', (select json_build_object('name', case when exists (select 1 from send_it.blocks x where x.who = auth.uid() and x.them = r.id) then 'a pilot you blocked' else r.name end, 'score', r.score) from ranked r where r.rank = (select rank - 1 from ranked where me)))
$$;

-- ---- Friends

-- Searches, asks and links used: 150 an hour, so nobody can walk through every name or pester everyone. Also makes sure there is a player.
create or replace function send_it.friend_step() returns uuid language plpgsql set search_path = '' as $$
declare me uuid := send_it.need_user(); n int;
begin
  insert into send_it.players (id, name) values (me, send_it.clean_name('', me)) on conflict do nothing;
  update send_it.players set looks = case when looks_from < now() - interval '1 hour' then 1 else looks + 1 end,
    looks_from = case when looks_from < now() - interval '1 hour' then now() else looks_from end where id = me returning looks into n;
  if exists (select 1 from send_it.players where id = me and suspended) then raise exception 'suspended' using errcode = '42501'; end if;
  if n > 150 then raise exception 'too many tries, try later' using errcode = '53400'; end if;
  return me;
end $$;

-- Whether either one has blocked the other
create or replace function send_it.blocked(x uuid, y uuid) returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from send_it.blocks where (who = x and them = y) or (who = y and them = x))
$$;

-- What a friend, or someone in a search, looks like to others: what the leaderboard already shows, and nothing else.
create or replace function send_it.card(p send_it.players, me uuid) returns json language sql stable set search_path = '' as $$
  select json_build_object('tag', p.tag, 'name', p.name, 'avatar', p.avatar, 'helmet', p.helmet, 'suit', p.suit, 'tie', send_it.tie(me, p.id), 'score', coalesce(sum(t.score), 0), 'levels', count(t.score))
  from (select max(b.score) score from send_it.bests b join send_it.levels l on l.id = b.level where b.player = p.id and l.overall and not p.hidden group by b.level) t
$$;

-- Everything the Friends panel shows: { code, findable, friends, asking, asked }
create or replace function public.my_friends() returns json language sql stable security definer set search_path = '' as $$
  with mine as (select send_it.card(p, auth.uid()) c, lower(p.name) name, f.state, f.by from send_it.friendships f join send_it.players p on p.id = case when f.a = auth.uid() then f.b else f.a end where send_it.need_user() in (f.a, f.b) and f.state <> 'no')
  select json_build_object('code', code, 'findable', findable,
    'friends', coalesce((select json_agg(c order by name) from mine where state = 'friends'), '[]'),
    'asking', coalesce((select json_agg(c order by name) from mine where state = 'asked' and by <> auth.uid()), '[]'),
    'asked', coalesce((select json_agg(c order by name) from mine where state = 'asked' and by = auth.uid()), '[]'))
  from send_it.players where id = send_it.need_user()
$$;

-- Who a share link is from, for the link's preview and the welcome. Open to everyone, so only what the leaderboard shows.
-- With a level (and a day for the daily flight), their best score there too.
create or replace function public.invite(p_code text, p_level text default null, p_day date default null) returns json language sql stable security definer set search_path = '' as $$
  select json_build_object('name', p.name, 'avatar', p.avatar, 'helmet', p.helmet, 'suit', p.suit, 'score',
    (select max(b.score) from send_it.bests b where b.player = p.id and b.level = p_level and (p_level <> 'daily' or b.week = p_day) and not p.hidden))
  from send_it.players p where p.code = p_code
$$;

-- Signing in with someone's link makes you friends at once, unless they removed you before. Returns their card, with tie 'friends' if it worked;
-- fresh: false when you already were. Null for a link that no longer works, and { me: true } for your own.
create or replace function public.join_friend(p_code text) returns json language plpgsql security definer set search_path = '' as $$
declare me uuid := send_it.friend_step(); them send_it.players; was text;
begin
  select * into them from send_it.players where code = p_code;
  if them.id is null then return null; end if;
  if them.id = me then return json_build_object('me', true); end if;
  if send_it.blocked(me, them.id) then return (send_it.card(them, me)::jsonb || '{"tie": null, "fresh": false}')::json; end if;
  select state into was from send_it.friendships where a = least(me, them.id) and b = greatest(me, them.id);
  insert into send_it.friendships as f (a, b, state, by) values (least(me, them.id), greatest(me, them.id), 'friends', me)
    on conflict (a, b) do update set state = 'friends', by = me, at = now() where f.state = 'asked' or (f.state = 'no' and f.by = me);
  return (send_it.card(them, me)::jsonb || jsonb_build_object('fresh', was is distinct from 'friends'))::json;
end $$;

-- Up to 12 players whose name has these letters. Names that start with them come first.
create or replace function public.find_players(p_name text) returns json language plpgsql security definer set search_path = '' as $$
declare me uuid := send_it.friend_step(); want text := lower(btrim(left(coalesce(p_name, ''), 16)));
begin
  if length(want) < 2 then return '[]'; end if;
  return coalesce((select json_agg(send_it.card(q.p, me) order by q.at, q.n) from (
    select p, position(want in lower(p.name)) at, row_number() over (order by position(want in lower(p.name)), length(p.name), p.created_at) n
    from send_it.players p where p.findable and not p.hidden and p.id <> me and not send_it.blocked(me, p.id) and position(want in lower(p.name)) > 0 order by n limit 12) q), '[]');
end $$;

-- Asks someone found by name or on a board, or says yes if they had asked first. Returns how you now stand.
create or replace function public.ask_friend(p_tag text) returns text language plpgsql security definer set search_path = '' as $$
<<f>> declare me uuid := send_it.friend_step(); them uuid;
begin
  select id into them from send_it.players where tag = p_tag and not hidden;
  if them is null or them = me then raise exception 'nobody by that tag' using errcode = 'P0002'; end if;
  if exists (select 1 from send_it.blocks where who = me and blocks.them = f.them) then raise exception 'you blocked them' using errcode = '22023'; end if;
  -- Blocked by them: it reads as asked, now and later, and they never hear of it
  if exists (select 1 from send_it.blocks where who = f.them and blocks.them = me) then
    insert into send_it.friendships as s (a, b, state, by) values (least(me, f.them), greatest(me, f.them), 'no', f.them) on conflict (a, b) do update set by = excluded.by where s.state = 'no';
    return 'asked';
  end if;
  if (select count(*) from send_it.friendships where me in (a, b) and by = me and state = 'asked') >= 50 then raise exception 'too many waiting' using errcode = '53400'; end if;
  insert into send_it.friendships as f (a, b, state, by) values (least(me, them), greatest(me, them), 'asked', me)
    on conflict (a, b) do update set state = case when f.state = 'asked' then 'friends' else 'asked' end, by = me, at = now() where (f.state = 'asked' and f.by <> me) or (f.state = 'no' and f.by = me);
  return send_it.tie(me, them);
end $$;

-- Says no to someone who asked, takes back an ask of your own, or ends a friendship. Except for taking back an ask, they can't ask you again.
create or replace function public.drop_friend(p_tag text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := send_it.need_user(); them uuid;
begin
  select id into them from send_it.players where tag = p_tag;
  delete from send_it.friendships where a = least(me, them) and b = greatest(me, them) and state = 'asked' and by = me;
  update send_it.friendships set state = 'no', by = me, at = now() where a = least(me, them) and b = greatest(me, them) and state <> 'no';
end $$;

-- A new link, so the old one stops working, and whether others can find you by name.
create or replace function public.new_link() returns text language sql security definer set search_path = '' as $$
  update send_it.players set code = send_it.handle() where id = send_it.need_user() returning code
$$;
create or replace function public.set_findable(p_on boolean) returns void language sql security definer set search_path = '' as $$
  update send_it.players set findable = coalesce(p_on, true) where id = send_it.need_user()
$$;

-- Deletes the signed-in player for good: sign-in, name, progress, friends and every score.
create or replace function public.delete_me() returns void language plpgsql security definer set search_path = '' as $$
begin delete from auth.users where id = send_it.need_user(); end $$;

revoke all on all functions in schema send_it from public;
revoke all on function public.my_player(), public.save_player(text, text, text, text, jsonb), public.post_score(text, text, text, int, real, date), public.board(text, text, boolean, int, text, date, boolean), public.delete_me() from public, anon, authenticated;
grant execute on function public.board(text, text, boolean, int, text, date, boolean) to anon, authenticated;
grant execute on function public.my_player(), public.save_player(text, text, text, text, jsonb), public.post_score(text, text, text, int, real, date), public.delete_me() to authenticated;
revoke all on function public.invite(text, text, date), public.my_friends(), public.join_friend(text), public.find_players(text), public.ask_friend(text), public.drop_friend(text), public.new_link(), public.set_findable(boolean) from public, anon, authenticated;
grant execute on function public.invite(text, text, date) to anon, authenticated;
grant execute on function public.my_friends(), public.join_friend(text), public.find_players(text), public.ask_friend(text), public.drop_friend(text), public.new_link(), public.set_findable(boolean) to authenticated;
notify pgrst, 'reload schema';
