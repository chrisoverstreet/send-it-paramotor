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
