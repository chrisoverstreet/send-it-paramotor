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
