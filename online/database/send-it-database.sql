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

-- Which pilot names are allowed. Written by make-names.js from online/worker/names.js: change the list there, not here.
-- Runs after schema.sql, and is safe to run again. Words added by hand to send_it.blocked_words stay.
begin;
insert into send_it.blocked_words (word, whole) values
  ('fuck', false),
  ('fucc', false),
  ('fukk', false),
  ('phuck', false),
  ('motherf', false),
  ('cunt', false),
  ('nigger', false),
  ('nigga', false),
  ('niggr', false),
  ('niglet', false),
  ('faggot', false),
  ('fagget', false),
  ('retard', false),
  ('libtard', false),
  ('tranny', false),
  ('whore', false),
  ('bitch', false),
  ('asshole', false),
  ('arsehole', false),
  ('asswipe', false),
  ('assfuck', false),
  ('assmunch', false),
  ('butthole', false),
  ('dickhead', false),
  ('dickface', false),
  ('dickless', false),
  ('suckmydick', false),
  ('suckmycock', false),
  ('suckmyballs', false),
  ('bigdick', false),
  ('smalldick', false),
  ('mydick', false),
  ('yourdick', false),
  ('dicksuck', false),
  ('cocksuck', false),
  ('cockhead', false),
  ('suckcock', false),
  ('bigcock', false),
  ('mycock', false),
  ('bullshit', false),
  ('shithead', false),
  ('shitface', false),
  ('shithole', false),
  ('shitbag', false),
  ('shitstain', false),
  ('shitty', false),
  ('shitter', false),
  ('shitlord', false),
  ('dipshit', false),
  ('batshit', false),
  ('apeshit', false),
  ('horseshit', false),
  ('eatshit', false),
  ('slutty', false),
  ('pornhub', false),
  ('pornstar', false),
  ('pornsite', false),
  ('pornograph', false),
  ('blowjob', false),
  ('handjob', false),
  ('rimjob', false),
  ('footjob', false),
  ('cumshot', false),
  ('cumdump', false),
  ('cumslut', false),
  ('jizz', false),
  ('dildo', false),
  ('masturbat', false),
  ('ejaculat', false),
  ('gangbang', false),
  ('deepthroat', false),
  ('buttplug', false),
  ('buttsex', false),
  ('analsex', false),
  ('phonesex', false),
  ('bukkake', false),
  ('creampie', false),
  ('fleshlight', false),
  ('upskirt', false),
  ('fellatio', false),
  ('cunnilingus', false),
  ('clitoris', false),
  ('orgasm', false),
  ('nympho', false),
  ('vagina', false),
  ('vulva', false),
  ('pussy', false),
  ('penises', false),
  ('mypenis', false),
  ('bigpenis', false),
  ('titties', false),
  ('bigtits', false),
  ('mytits', false),
  ('nicetits', false),
  ('poontang', false),
  ('schlong', false),
  ('splooge', false),
  ('fingerbang', false),
  ('circlejerk', false),
  ('jerkoff', false),
  ('jackoff', false),
  ('carpetmunch', false),
  ('fudgepack', false),
  ('muffdiv', false),
  ('goldenshower', false),
  ('doggystyle', false),
  ('hitler', false),
  ('himmler', false),
  ('goebbels', false),
  ('siegheil', false),
  ('heilhit', false),
  ('neonazi', false),
  ('swastika', false),
  ('whitepower', false),
  ('killjews', false),
  ('gasthejews', false),
  ('binladen', false),
  ('kukluxklan', false),
  ('holocaust', false),
  ('wetback', false),
  ('raghead', false),
  ('towelhead', false),
  ('sandnig', false),
  ('jigaboo', false),
  ('jiggaboo', false),
  ('porchmonkey', false),
  ('beaner', false),
  ('zipperhead', false),
  ('pickaninny', false),
  ('shemale', false),
  ('bulldyke', false),
  ('pedophil', false),
  ('paedophil', false),
  ('pedobear', false),
  ('childmolest', false),
  ('molester', false),
  ('daterap', false),
  ('rapeyou', false),
  ('bestiality', false),
  ('beastiality', false),
  ('necrophil', false),
  ('zoophil', false),
  ('jailbait', false),
  ('nambla', false),
  ('killyourself', false),
  ('killurself', false),
  ('killyoself', false),
  ('hangyourself', false),
  ('neckyourself', false),
  ('vaffanculo', false),
  ('hurensohn', false),
  ('arschloch', false),
  ('hijodeputa', false),
  ('pendejo', false),
  ('maricon', false),
  ('gilipollas', false),
  ('encule', false),
  ('filsdepute', false),
  ('caralho', false),
  ('wichser', false),
  ('shit', true),
  ('sht', true),
  ('shite', true),
  ('nazi', true),
  ('kike', true),
  ('pedo', true),
  ('paedo', true),
  ('fag', true),
  ('fagg', true),
  ('fck', true),
  ('fuk', true),
  ('fuq', true),
  ('fuc', true),
  ('fux', true),
  ('btch', true),
  ('cnt', true),
  ('ngger', true),
  ('sshole', true),
  ('slut', true),
  ('twat', true),
  ('wank', true),
  ('wanker', true),
  ('cock', true),
  ('penis', true),
  ('dickpic', true),
  ('porn', true),
  ('porno', true),
  ('pron', true),
  ('rapist', true),
  ('rape', true),
  ('raper', true),
  ('rapey', true),
  ('raping', true),
  ('molest', true),
  ('incest', true),
  ('tits', true),
  ('titty', true),
  ('boob', true),
  ('anal', true),
  ('anus', true),
  ('clit', true),
  ('cum', true),
  ('milf', true),
  ('hentai', true),
  ('horny', true),
  ('orgy', true),
  ('sperm', true),
  ('felch', true),
  ('fisting', true),
  ('sodomy', true),
  ('sodomize', true),
  ('queef', true),
  ('sex', true),
  ('skank', true),
  ('thot', true),
  ('spastic', true),
  ('cuck', true),
  ('incel', true),
  ('spic', true),
  ('spick', true),
  ('coon', true),
  ('gook', true),
  ('chink', true),
  ('paki', true),
  ('nigg', true),
  ('nig', true),
  ('negroid', true),
  ('darkie', true),
  ('trannie', true),
  ('homo', true),
  ('lesbo', true),
  ('kkk', true),
  ('jihadi', true),
  ('kys', true),
  ('kms', true),
  ('gtfo', true),
  ('stfu', true),
  ('mofo', true),
  ('puta', true),
  ('puto', true),
  ('mierda', true),
  ('cabron', true),
  ('joder', true),
  ('chinga', true),
  ('pinche', true),
  ('culero', true),
  ('putain', true),
  ('salope', true),
  ('connard', true),
  ('connasse', true),
  ('merde', true),
  ('fotze', true),
  ('scheisse', true),
  ('cazzo', true),
  ('stronzo', true),
  ('minchia', true),
  ('puttana', true),
  ('buceta', true),
  ('foda', true),
  ('kurwa', true),
  ('blyat', true),
  ('cyka', true),
  ('pizda', true),
  ('pidor', true)
  on conflict (word) do update set whole = excluded.whole;

-- A blocked word as a pattern: digits and lookalike letters count, and letters may repeat. See pattern() in names.js, which must say the same.
create or replace function send_it.spell(w text, whole boolean) returns text language sql immutable set search_path = '' as $$
  with l as (select n, case c when 'a' then '[a4]' when 'b' then '[b8]' when 'e' then '[e3]' when 'g' then '[g69]' when 'i' then '[i1l]' when 'l' then '[l1]' when 'o' then '[o0]'
    when 's' then '[s5]' when 't' then '[t7]' when 'u' then '[uv]' when 'z' then '[z2]' else c end c from regexp_split_to_table(regexp_replace(lower(w), '[^a-z]', '', 'g'), '') with ordinality x (c, n))
  select case when whole then '(?<![a-z0-9])(?:' || string_agg(c || '(?:' || c || c || '+)?', '' order by n) || '|' || string_agg(c || '+', '[^a-z0-9]+' order by n) || ')[sz5]*(?![a-z])'
    else string_agg(c || '+', '' order by n) || '|(?<![a-z0-9])' || string_agg(c || '+', '[^a-z0-9]*' order by n) || '(?![a-z])' end from l
$$;

-- A name as the rules read it: accents off, lookalike letters from other alphabets swapped, OrbitChris as two words, small letters, numbers on their own left out.
create or replace function send_it.plain_name(tidy text) returns text language sql immutable set search_path = '' as $$
  select regexp_replace(regexp_replace(lower(regexp_replace(translate(regexp_replace(normalize(tidy, NFKD), '[\u0300-\u036f]', '', 'g'),
    'АаВвЕеЗзІіЇїЈјКкМмНнОоРрСсТтУуХхЅѕԁԛԝгпиғһӏΑαΒβΕεΖζΗηΙιΚκΜμΝνΟοΡρΤτΥυΧχωıøØłŁđĐæßþɑɡɩʀѵցսոօհɴ', 'aabbee33iiiijjkkmmhhooppccttyyxxssdqwrnnfhlaabbeezznniikkmmnnooppttuuxxwioollddasbagirvgunohn'), '(?<=[a-z]{3})(?=[A-Z][a-z]{2})', ' ', 'g') collate "C"),
    'scunthorpe|octopussy|pussycat|pussywillow|pussyfoot', ' ', 'g'), '(?<![a-z0-9])[0-9]+(?![a-z0-9])', ' ', 'g')
$$;

-- Letters, digits, spaces and . _ ' - only, 16 at most. Blocked or empty names become "Pilot 1234".
create or replace function send_it.clean_name(raw text, who uuid) returns text language plpgsql stable set search_path = '' as $$
declare
  tidy text := btrim(left(btrim(regexp_replace(regexp_replace(coalesce(raw, ''), '[^[:alnum:] ._''-]', '', 'g'), '\s+', ' ', 'g')), 16));
  words text := send_it.plain_name(tidy);
begin
  if tidy !~ '[[:alnum:]]' or tidy ~ '(?<![0-9])14[^a-zA-Z0-9]?88(?![0-9])' or exists (select 1 from send_it.blocked_words b where words ~ send_it.spell(b.word, b.whole)) then
    return 'Pilot ' || (1000 + abs(hashtext(who::text)::bigint) % 9000);
  end if;
  return tidy;
end $$;
revoke all on function send_it.spell(text, boolean), send_it.plain_name(text), send_it.clean_name(text, uuid) from public;
commit;

-- Written by make-levels.js. Run after schema.sql, and again whenever levels or gear change.
insert into send_it.levels (id, base, par, fastest, overall) values
  ('river-short', 5254, 115, 32, false),
  ('river', 11440, 260, 71, true),
  ('river-long', 16671, 375, 104, false),
  ('dunes-short', 5610, 135, 36, false),
  ('dunes', 12186, 285, 78, true),
  ('dunes-long', 16374, 385, 106, false),
  ('beach-short', 4872, 110, 28, false),
  ('beach', 10828, 260, 67, true),
  ('beach-long', 15259, 365, 94, false),
  ('mountains-short', 5516, 125, 32, false),
  ('mountains', 13290, 285, 75, true),
  ('mountains-long', 18115, 400, 105, false),
  ('iceland-short', 5976, 135, 34, false),
  ('iceland', 12258, 285, 73, true),
  ('iceland-long', 17888, 415, 106, false),
  ('farm-short', 5142, 120, 31, false),
  ('farm', 11864, 280, 73, true),
  ('farm-long', 17138, 405, 106, false),
  ('canyon-short', 5408, 130, 33, false),
  ('canyon', 11964, 285, 73, true),
  ('canyon-long', 16698, 390, 101, false),
  ('flyin-short', 3992, 85, 22, false),
  ('flyin', 11254, 275, 72, true),
  ('flyin-long', 19056, 465, 121, false),
  ('towers-short', 6856, 165, 42, false),
  ('towers', 12156, 285, 74, true),
  ('towers-long', 17570, 405, 105, false),
  ('daily', 12909, 275, 42, false)
  on conflict (id) do update set base = excluded.base, par = excluded.par, fastest = excluded.fastest, overall = excluded.overall;
insert into send_it.gear (kind, id) values
  ('wing', 'pudding'),
  ('wing', 'noodle'),
  ('wing', 'weekend'),
  ('wing', 'badidea'),
  ('wing', 'darkside'),
  ('motor', 'espresso'),
  ('motor', 'leafblower'),
  ('motor', 'complaint')
  on conflict do nothing;

-- Ghosts: the path of a player's best finished flight on each board, so friends can race it. Runs after schema.sql and is safe to run again.
-- One row per player and board (a level and length, such as 'river-short'), so a player can never fill the database. The daily flight keeps
-- only its latest day. The path is packed bytes (game/ghosts.js), 6 to 10 KB for most flights and never over 18 KB. The game treats it as untrusted.
create table if not exists send_it.runs (
  player uuid not null references send_it.players (id) on delete cascade,
  level text not null references send_it.levels (id), day date,
  wing text not null, motor text not null, score int not null, seconds real not null,
  paint jsonb, track bytea not null, at timestamptz not null default now(),
  primary key (player, level), constraint runs_size check (octet_length(track) between 30 and 18000 and length(paint::text) <= 300)
);
alter table send_it.runs alter column track set storage external;   -- already packed, so don't spend time squeezing it again
alter table send_it.runs enable row level security;

-- Saves the flight behind a score that is already on the board. Anything else is refused, and so is a flight worse than the one saved.
-- Returns whether it was kept.
create or replace function public.post_run(p_level text, p_wing text, p_motor text, p_score int, p_seconds real, p_track text, p_paint jsonb default null, p_day date default null) returns boolean
language plpgsql security definer set search_path = '' as $$
declare me uuid := send_it.friend_step(); kept int;
begin
  if p_level = 'daily' then
    if p_day is null then raise exception 'which day' using errcode = '22023'; end if;
  else p_day := null; end if;
  if p_track is null or length(p_track) not between 40 and 24000 or p_track !~ '^[A-Za-z0-9+/]+={0,2}$' or length(p_track) % 4 <> 0
    or (p_paint is not null and (jsonb_typeof(p_paint) not in ('object', 'null') or length(p_paint::text) > 300)) then
    raise exception 'bad flight' using errcode = '22023';
  end if;
  -- bests holds the best score of each week (or day) for a wing and motor, so a match means nothing better was posted beside it
  if not exists (select 1 from send_it.bests b where b.player = me and b.level = p_level and b.wing = p_wing and b.motor = p_motor and b.score = p_score and b.seconds = p_seconds and (p_day is null or b.week = p_day)) then
    raise exception 'no such score' using errcode = '22023';
  end if;
  insert into send_it.runs as r (player, level, day, wing, motor, score, seconds, paint, track)
    values (me, p_level, p_day, p_wing, p_motor, p_score, p_seconds, nullif(p_paint, 'null'), decode(p_track, 'base64'))
    on conflict (player, level) do update set day = excluded.day, wing = excluded.wing, motor = excluded.motor, score = excluded.score, seconds = excluded.seconds, paint = excluded.paint, track = excluded.track, at = now()
    where excluded.day > r.day or (excluded.day is not distinct from r.day and (excluded.score, -excluded.seconds) > (r.score, -r.seconds));
  get diagnostics kept = row_count;
  return kept > 0;
end $$;

-- Which boards the signed-in player and their accepted friends have a ghost on, without the paths: [{ me, tag, name, avatar, helmet, suit, level, day, wing, motor, score, seconds }]
create or replace function public.friend_runs() returns json language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object('me', p.id = auth.uid(), 'tag', case when p.id <> auth.uid() then p.tag end, 'name', p.name, 'avatar', p.avatar, 'helmet', p.helmet, 'suit', p.suit,
    'level', r.level, 'day', r.day, 'wing', r.wing, 'motor', r.motor, 'score', r.score, 'seconds', r.seconds) order by r.score desc), '[]')
  from send_it.runs r join send_it.players p on p.id = r.player
  where (p.id = send_it.need_user() or (not p.hidden and send_it.tie(auth.uid(), p.id) = 'friends')) and (r.day is null or r.day >= (now() at time zone 'utc')::date - 1)
$$;

-- One ghost as the game gets it
create or replace function send_it.ghost(r send_it.runs, p send_it.players) returns json language sql stable set search_path = '' as $$
  select json_build_object('name', p.name, 'avatar', p.avatar, 'helmet', p.helmet, 'suit', p.suit, 'level', r.level, 'day', r.day, 'wing', r.wing, 'motor', r.motor, 'paint', r.paint,
    'score', r.score, 'seconds', r.seconds, 'track', replace(encode(r.track, 'base64'), E'\n', ''))
$$;
-- An accepted friend's ghost, by tag. No tag: the player's own. Null when there is none, or they aren't friends.
create or replace function public.friend_run(p_tag text, p_level text, p_day date default null) returns json language sql stable security definer set search_path = '' as $$
  select send_it.ghost(r, p) from send_it.runs r join send_it.players p on p.id = r.player
  where r.level = p_level and (p_level <> 'daily' or r.day = p_day) and send_it.need_user() is not null
    and case when p_tag is null then p.id = auth.uid() else p.tag = p_tag and not p.hidden and send_it.tie(auth.uid(), p.id) = 'friends' end
$$;
-- The ghost of whoever sent a share link. Works signed out, like invite(): the code is something they handed out, and new_link() ends it.
create or replace function public.link_run(p_code text, p_level text, p_day date default null) returns json language sql stable security definer set search_path = '' as $$
  select send_it.ghost(r, p) from send_it.runs r join send_it.players p on p.id = r.player
  where p.code = p_code and not p.hidden and r.level = p_level and (p_level <> 'daily' or r.day = p_day)
$$;

revoke all on send_it.runs from public, anon, authenticated;
revoke all on function send_it.ghost(send_it.runs, send_it.players) from public;
revoke all on function public.post_run(text, text, text, int, real, text, jsonb, date), public.friend_runs(), public.friend_run(text, text, date), public.link_run(text, text, date) from public, anon, authenticated;
grant execute on function public.post_run(text, text, text, int, real, text, jsonb, date), public.friend_runs(), public.friend_run(text, text, date) to authenticated;
grant execute on function public.link_run(text, text, date) to anon, authenticated;
notify pgrst, 'reload schema';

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

-- Reporting and blocking other players, and Chris's side of it (the Reports part of /stats/). Runs after schema.sql, names.sql, ghosts.sql
-- and notes.sql, and is safe to run again. The blocks table is in schema.sql, because the boards and friends check it.
--
-- A player on a board or in Friends is known by their tag. Someone in a group flight may be a guest without an account, so there the room
-- (online/worker/rooms.js) gives each phone an id that says nothing about who they are. The two are never matched up.
create table if not exists send_it.reports (
  id bigint generated always as identity primary key, at timestamptz not null default now(),
  about uuid references send_it.players (id) on delete cascade,      -- a player with an account...
  phone text,                                                        -- ...or a phone in a group flight
  by uuid references auth.users (id) on delete set null,             -- null: a guest in a group flight
  name text not null, reason text not null check (reason in ('name', 'cheating', 'bothering', 'other')), note text not null default '', place text not null default '',
  settled timestamptz, ruling text,
  check ((about is null) <> (phone is null))
);
create index if not exists reports_about on send_it.reports (about); create index if not exists reports_phone on send_it.reports (phone);
create index if not exists reports_open on send_it.reports (at) where settled is null;
-- Phones kept out of group flights
create table if not exists send_it.kept_out (phone text primary key, name text not null, at timestamptz not null default now());
alter table send_it.reports enable row level security;
alter table send_it.kept_out enable row level security;
revoke all on send_it.reports, send_it.kept_out, send_it.blocks from public, anon, authenticated;

-- A name with everything but its letters and digits off, so a name that was taken down can't come back with a dot in it
create or replace function send_it.bare(n text) returns text language sql stable set search_path = '' as $$
  select coalesce(nullif(regexp_replace(send_it.plain_name(coalesce(n, '')), '[^[:alnum:]]', '', 'g'), ''), lower(btrim(coalesce(n, ''))))
$$;

-- ---- Blocking. It ends a friendship, and neither can find, ask or join the other. The one who blocked no longer sees the other on any board.
-- The other isn't told: asking again just reads 'asked' for ever.
create or replace function public.block_player(p_tag text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := send_it.need_user(); them uuid;
begin
  select id into them from send_it.players where tag = p_tag;
  if them is null or them = me then raise exception 'nobody by that tag' using errcode = 'P0002'; end if;
  insert into send_it.players (id, name) values (me, send_it.clean_name('', me)) on conflict do nothing;
  if (select count(*) from send_it.blocks where who = me) >= 500 then raise exception 'too many blocked' using errcode = '53400'; end if;
  insert into send_it.blocks (who, them) values (me, them) on conflict do nothing;
  update send_it.friendships set state = 'no', by = me, at = now() where a = least(me, them) and b = greatest(me, them) and not (state = 'no' and by = them);
end $$;

create or replace function public.unblock_player(p_tag text) returns void language plpgsql security definer set search_path = '' as $$
<<u>> declare me uuid := send_it.need_user(); them uuid;
begin
  select id into them from send_it.players where tag = p_tag;
  delete from send_it.blocks where who = me and blocks.them = u.them;
  if found then delete from send_it.friendships where a = least(me, u.them) and b = greatest(me, u.them) and state = 'no' and by = me; end if;
end $$;

create or replace function public.my_blocks() returns json language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object('tag', p.tag, 'name', p.name, 'avatar', p.avatar, 'helmet', p.helmet, 'suit', p.suit) order by b.at desc), '[]')
  from send_it.blocks b join send_it.players p on p.id = b.them where b.who = send_it.need_user()
$$;

-- ---- Reporting. One waiting report from each player about each player: a second one replaces the first.
create or replace function send_it.report_note(t text) returns text language sql immutable set search_path = ''
  as $$ select btrim(left(regexp_replace(coalesce(t, ''), '[[:cntrl:]]+', ' ', 'g'), 300)) $$;

create or replace function public.report_player(p_tag text, p_reason text, p_note text default '', p_place text default '') returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := send_it.need_user(); them send_it.players;
begin
  select * into them from send_it.players where tag = p_tag;
  if them.id is null or them.id = me then raise exception 'nobody by that tag' using errcode = 'P0002'; end if;
  if p_reason is null or p_reason not in ('name', 'cheating', 'bothering', 'other') then raise exception 'bad reason' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('report' || me::text, 0));
  if (select count(*) from send_it.reports where by = me and at > now() - interval '1 day') >= 20 then raise exception 'too many reports' using errcode = '53400'; end if;
  delete from send_it.reports where settled < now() - interval '180 days';
  delete from send_it.reports where by = me and about = them.id and settled is null;
  insert into send_it.reports (about, by, name, reason, note, place) values (them.id, me, them.name, p_reason, send_it.report_note(p_note), left(regexp_replace(coalesce(p_place, ''), '[^a-z0-9: -]', '', 'g'), 40));
end $$;

-- From a group flight. Guests fly there too, so this is open to everyone, with a limit for each day. The name comes from the reporter's phone.
create or replace function public.report_group(p_phone text, p_name text, p_reason text, p_note text default '') returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if coalesce(p_phone, '') !~ '^[0-9a-f]{16}$' or p_reason is null or p_reason not in ('name', 'cheating', 'bothering', 'other') then raise exception 'bad report' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('report group', 0));
  if (select count(*) from send_it.reports where phone is not null and at > now() - interval '1 day') >= 300 or (select count(*) from send_it.reports where phone = p_phone and settled is null) >= 20
    or (me is not null and (select count(*) from send_it.reports where by = me and at > now() - interval '1 day') >= 20) then raise exception 'too many reports' using errcode = '53400'; end if;
  delete from send_it.reports where settled < now() - interval '180 days';
  if me is not null then delete from send_it.reports where by = me and phone = p_phone and settled is null; end if;
  insert into send_it.reports (phone, by, name, reason, note, place) values (p_phone, me, coalesce(nullif(btrim(left(regexp_replace(coalesce(p_name, ''), '[^[:alnum:] ._''-]', '', 'g'), 16)), ''), 'No name'), p_reason, send_it.report_note(p_note), 'group flight');
end $$;

-- Asked by the room when a phone comes in. It gives away nothing but yes or no about an id the asker already has.
create or replace function public.may_group(p_phone text) returns boolean language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from send_it.kept_out where phone = p_phone)
$$;

-- ---- Chris's side. Only for accounts in send_it.watchers.
create or replace function send_it.need_watcher() returns uuid language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null or not exists (select 1 from send_it.watchers where id = auth.uid()) then raise exception 'not yours to see' using errcode = '42501'; end if;
  return auth.uid();
end $$;

-- { open: [{ tag or phone, name, was, people, score, levels, suspended, latest, reports: [{ reason, note, name, place, at }] }], out: [{ tag or phone, name, at }], settled }
create or replace function public.reports() returns json language plpgsql stable security definer set search_path = '' as $$
declare r json;
begin
  perform send_it.need_watcher();
  select json_build_object(
    'open', (select coalesce(json_agg(q order by q.people desc, q.latest desc), '[]') from (
      select p.tag, r.phone, coalesce(p.name, (array_agg(r.name order by r.at desc))[1]) as name, coalesce(p.suspended, false) as suspended,
        coalesce(p.hidden, false) as hidden, (select coalesce(sum(t.s), 0) from (select max(b.score) s from send_it.bests b join send_it.levels l on l.id = b.level where b.player = p.id and l.overall group by b.level) t) as score,
        -- guests can't be told apart, so all of them together count as one person
        count(distinct coalesce(r.by::text, 'guest')) as people, max(r.at) as latest,
        (array_agg(json_build_object('reason', r.reason, 'note', r.note, 'name', r.name, 'place', r.place, 'at', r.at, 'guest', r.by is null) order by r.at desc))[1:20] as reports
      from send_it.reports r left join send_it.players p on p.id = r.about where r.settled is null group by p.id, r.phone limit 100) q),
    'out', (select coalesce(json_agg(q order by q.at desc nulls last), '[]') from (
      select p.tag, null::text as phone, coalesce((select r.name from send_it.reports r where r.about = p.id and r.ruling = 'suspend' order by r.settled desc limit 1), p.name) as name, (select max(r.settled) from send_it.reports r where r.about = p.id and r.ruling = 'suspend') as at from send_it.players p where p.suspended
      union all select null, k.phone, k.name, k.at from send_it.kept_out k) q),
    'settled', (select count(*) from send_it.reports where settled is not null)) into r;
  return r;
end $$;

-- What to do about someone. Settles every waiting report about them.
--   fine     nothing wrong, close the reports
--   rename   take the name down: they become 'Pilot 1234' and can't use that name again
--   suspend  rename, plus off the boards, no friends, and their share link stops working. For a phone: kept out of group flights
--   restore  undo suspend. The old name stays down
create or replace function public.settle(p_tag text, p_phone text, p_ruling text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := send_it.need_watcher(); them send_it.players;
begin
  if p_ruling is null or p_ruling not in ('fine', 'rename', 'suspend', 'restore') or (p_tag is null) = (p_phone is null) or (p_phone is not null and p_ruling = 'rename') then raise exception 'bad ruling' using errcode = '22023'; end if;
  if p_tag is not null then
    select * into them from send_it.players where tag = p_tag for update;
    if them.id is null then raise exception 'nobody by that tag' using errcode = 'P0002'; end if;
    if p_ruling in ('rename', 'suspend') then
      if exists (select 1 from send_it.watchers where id = them.id) then raise exception 'that is you' using errcode = '22023'; end if;
      -- the name they have now, and the ones that were reported, unless a name is the kind the game hands out itself
      update send_it.players set name = send_it.clean_name('', them.id), refused = (select coalesce(array_agg(distinct x), '{}') from (
          select unnest(refused) x union select send_it.bare(n) from (select them.name n union select name from send_it.reports where about = them.id and settled is null and reason = 'name') o where n !~ '^Pilot [0-9]{4}$') q)
        where id = them.id;
    end if;
    if p_ruling = 'suspend' then
      update send_it.players set suspended = true, hidden = true, code = send_it.handle() where id = them.id;
      delete from send_it.friendships where them.id in (a, b);
    elsif p_ruling = 'restore' then update send_it.players set suspended = false, hidden = false where id = them.id; end if;
    update send_it.reports set settled = now(), ruling = p_ruling where about = them.id and settled is null;
  else
    if p_phone !~ '^[0-9a-f]{16}$' then raise exception 'bad phone' using errcode = '22023'; end if;
    if p_ruling = 'suspend' then insert into send_it.kept_out (phone, name) values (p_phone, coalesce((select name from send_it.reports where phone = p_phone order by at desc limit 1), 'No name')) on conflict do nothing;
    elsif p_ruling = 'restore' then delete from send_it.kept_out where phone = p_phone; end if;
    update send_it.reports set settled = now(), ruling = p_ruling where phone = p_phone and settled is null;
  end if;
end $$;

-- Asked by online/worker/alerts.js every 15 minutes, for the email to Chris. Open to all, so it gives away only one word:
-- 'new' if a report came in during the 15 minutes up to p_to and none was already waiting from the 3 hours before, else 'waiting' or 'none'.
create or replace function public.report_alert(p_to timestamptz) returns text language sql stable security definer set search_path = '' as $$
  select case when not exists (select 1 from send_it.reports where settled is null) then 'none'
    when p_to between now() - interval '1 hour' and now()
      and exists (select 1 from send_it.reports where settled is null and at > p_to - interval '15 minutes' and at <= p_to)
      and not exists (select 1 from send_it.reports where settled is null and at > p_to - interval '195 minutes' and at <= p_to - interval '15 minutes') then 'new'
    else 'waiting' end
$$;

revoke all on function send_it.bare(text), send_it.report_note(text), send_it.need_watcher() from public;
revoke all on function public.block_player(text), public.unblock_player(text), public.my_blocks(), public.report_player(text, text, text, text), public.report_group(text, text, text, text), public.may_group(text), public.reports(), public.settle(text, text, text), public.report_alert(timestamptz) from public, anon, authenticated;
grant execute on function public.block_player(text), public.unblock_player(text), public.my_blocks(), public.report_player(text, text, text, text), public.reports(), public.settle(text, text, text) to authenticated;
grant execute on function public.report_group(text, text, text, text), public.may_group(text), public.report_alert(timestamptz) to anon, authenticated;
notify pgrst, 'reload schema';

-- What's needed to cancel a player's Apple sign-in when they delete their account, which Apple requires of apps. Runs before join.sql. Safe to run again.
-- Apple gives one key per player and per place they signed in (website or iPhone app). It can only be used together with the private key
-- in the Supabase function "apple" (online/functions/apple), and only that function can read this table. Deleting the player deletes it too.
create table if not exists send_it.apple_keys (player uuid not null references auth.users (id) on delete cascade, client text not null, key text not null, at timestamptz not null default now(), primary key (player, client));
alter table send_it.apple_keys enable row level security;
revoke all on send_it.apple_keys from public, anon, authenticated;

create or replace function public.apple_keep(p_player uuid, p_client text, p_key text) returns void language sql security definer set search_path = '' as $$
  insert into send_it.apple_keys (player, client, key) values (p_player, p_client, p_key) on conflict (player, client) do update set key = excluded.key, at = now()
$$;
create or replace function public.apple_kept(p_player uuid) returns json language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object('client', client, 'key', key)), '[]') from send_it.apple_keys where player = p_player
$$;
revoke all on function public.apple_keep(uuid, text, text), public.apple_kept(uuid) from public, anon, authenticated;
grant execute on function public.apple_keep(uuid, text, text), public.apple_kept(uuid) to service_role;
notify pgrst, 'reload schema';

-- Joining two pilots of one person, for the Connect Apple button. Runs after ghosts.sql, notes.sql and apple.sql. Safe to run again.
-- The game holds both sign-ins at that moment. The pilot that goes away asks for a one-time code with its own sign-in, and the pilot that stays
-- hands the code in with its own. So nobody can take over a pilot they can't sign in to. All of it happens at once, or none of it.
create table if not exists send_it.joins (player uuid primary key references auth.users (id) on delete cascade, code text not null unique, until timestamptz not null);
alter table send_it.joins enable row level security;
revoke all on send_it.joins from public, anon, authenticated;

-- Called by the pilot that goes away. Returns { code, name, scores, friends }, so the game can ask first when there is something in it.
create or replace function public.join_ask() returns json language plpgsql security definer set search_path = '' as $$
declare me uuid := send_it.need_user(); c text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  insert into send_it.joins (player, code, until) values (me, c, now() + interval '2 minutes') on conflict (player) do update set code = excluded.code, until = excluded.until;
  return json_build_object('code', c, 'name', (select name from send_it.players where id = me), 'scores', (select count(distinct level) from send_it.bests where player = me),
    'friends', (select count(*) from send_it.friendships where me in (a, b) and state = 'friends'));
end $$;

-- Called by the pilot that stays: takes the other one's better scores, ghosts, friends and sign-ins, then deletes it. Its name, look and share link end.
-- The game merges the progress itself, since only it knows how.
create or replace function public.join_take(p_code text) returns boolean language plpgsql security definer set search_path = '' as $$
<<j>> declare me uuid := send_it.need_user(); them uuid;
begin
  delete from send_it.joins where code = p_code and until > now() returning player into them;
  if them is null or them = me then raise exception 'no such code' using errcode = '22023'; end if;
  perform 1 from auth.users where id in (me, them) order by id for update;
  insert into send_it.players (id, name) values (me, send_it.clean_name('', me)) on conflict do nothing;
  update send_it.players set hidden = true where id = me and exists (select 1 from send_it.players where id = them and hidden);   -- joining is no way back onto the boards

  insert into send_it.bests as b (player, level, wing, week, motor, score, seconds, at) select me, level, wing, week, motor, score, seconds, at from send_it.bests where player = them
    on conflict (player, level, wing, motor, week) do update set score = excluded.score, seconds = excluded.seconds, at = excluded.at where (excluded.score, -excluded.seconds) > (b.score, -b.seconds);
  insert into send_it.runs as r (player, level, day, wing, motor, score, seconds, paint, track, at) select me, level, day, wing, motor, score, seconds, paint, track, at from send_it.runs where player = them
    on conflict (player, level) do update set day = excluded.day, wing = excluded.wing, motor = excluded.motor, score = excluded.score, seconds = excluded.seconds, paint = excluded.paint, track = excluded.track, at = excluded.at
    where excluded.day > r.day or (excluded.day is not distinct from r.day and (excluded.score, -excluded.seconds) > (r.score, -r.seconds));
  -- A friendship or a no wins over an ask that's still waiting. Otherwise the pilot that stays keeps what it had.
  insert into send_it.friendships as f (a, b, state, by, at)
    select least(me, x), greatest(me, x), state, case when by = them then me else by end, at from (select case when a = them then b else a end x, state, by, at from send_it.friendships where them in (a, b)) q where x <> me
    on conflict (a, b) do update set state = excluded.state, by = excluded.by, at = excluded.at where f.state = 'asked' and excluded.state <> 'asked';
  -- Blocks go along both ways, and so do a suspension, names that were taken down, and reports
  insert into send_it.blocks (who, them, at) select me, b.them, at from send_it.blocks b where b.who = j.them and b.them <> me on conflict do nothing;
  insert into send_it.blocks (who, them, at) select b.who, me, at from send_it.blocks b where b.them = j.them and b.who <> me on conflict do nothing;
  update send_it.players p set suspended = p.suspended or o.suspended, refused = p.refused || o.refused from send_it.players o where p.id = me and o.id = j.them;
  update send_it.reports set about = me where about = j.them and by is distinct from me; update send_it.reports set by = me where by = j.them;
  insert into send_it.watchers select me where exists (select 1 from send_it.watchers where id = them) on conflict do nothing;

  insert into send_it.apple_keys (player, client, key, at) select me, client, key, at from send_it.apple_keys where player = them on conflict (player, client) do update set key = excluded.key, at = excluded.at;   -- see apple.sql

  -- An emailed sign-in belongs to its address, so it can't move. Google and Apple can.
  update auth.identities set user_id = me, updated_at = now() where user_id = them and provider <> 'email';
  update auth.users u set updated_at = now(), raw_app_meta_data = coalesce(u.raw_app_meta_data, '{}') || jsonb_build_object('providers', (select jsonb_agg(distinct provider) from auth.identities where user_id = me)) where id = me;
  delete from auth.users where id = them;
  return true;
end $$;

revoke all on function public.join_ask(), public.join_take(text) from public, anon, authenticated;
grant execute on function public.join_ask(), public.join_take(text) to authenticated;
notify pgrst, 'reload schema';

-- Google also sends a player's real name and photo. The game never uses them, so they're dropped before Supabase saves the sign-in. Safe to run again.
-- Someone who signed in before this loses theirs the next time their sign-in is saved.
create or replace function send_it.no_names() returns trigger language plpgsql set search_path = '' as $$
declare extra text[] := array['name', 'full_name', 'given_name', 'family_name', 'nickname', 'preferred_username', 'user_name', 'picture', 'avatar_url', 'custom_claims'];
begin
  if tg_table_name = 'users' then new.raw_user_meta_data := new.raw_user_meta_data - extra; else new.identity_data := new.identity_data - extra; end if;
  return new;
end $$;
revoke all on function send_it.no_names() from public;
create or replace trigger send_it_no_names before insert or update on auth.users for each row execute function send_it.no_names();
create or replace trigger send_it_no_names before insert or update on auth.identities for each row execute function send_it.no_names();
