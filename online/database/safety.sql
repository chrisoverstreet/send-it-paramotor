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
