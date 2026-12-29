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
