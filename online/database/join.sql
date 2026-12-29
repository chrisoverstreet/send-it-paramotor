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
