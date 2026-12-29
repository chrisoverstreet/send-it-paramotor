// Writes names.sql, the pilot name rules for the database, from the one list in ../worker/names.js. Run after changing that list:
// node make-names.js
import('../worker/names.js').then(({ PART, WHOLE, FINE, LIKE }) => {
  const q = s => `'${s.replace(/'/g, "''")}'`, rows = [...PART.map(w => [w, false]), ...WHOLE.map(w => [w, true])];
  for (const [w] of rows) if (!/^[a-z]+$/.test(w)) throw Error('letters only: ' + w); if (new Set(rows.map(r => r[0])).size !== rows.length) throw Error('a word is listed twice');
  require('fs').writeFileSync(__dirname + '/names.sql', `-- Which pilot names are allowed. Written by make-names.js from online/worker/names.js: change the list there, not here.
-- Runs after schema.sql, and is safe to run again. Words added by hand to send_it.blocked_words stay.
begin;
insert into send_it.blocked_words (word, whole) values
${rows.map(([w, whole]) => `  (${q(w)}, ${whole})`).join(',\n')}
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
  select regexp_replace(regexp_replace(lower(regexp_replace(translate(regexp_replace(normalize(tidy, NFKD), '[\\u0300-\\u036f]', '', 'g'),
    ${q(LIKE[0])}, ${q(LIKE[1])}), '(?<=[a-z]{3})(?=[A-Z][a-z]{2})', ' ', 'g') collate "C"),
    ${q(FINE.join('|'))}, ' ', 'g'), '(?<![a-z0-9])[0-9]+(?![a-z0-9])', ' ', 'g')
$$;

-- Letters, digits, spaces and . _ ' - only, 16 at most. Blocked or empty names become "Pilot 1234".
create or replace function send_it.clean_name(raw text, who uuid) returns text language plpgsql stable set search_path = '' as $$
declare
  tidy text := btrim(left(btrim(regexp_replace(regexp_replace(coalesce(raw, ''), '[^[:alnum:] ._''-]', '', 'g'), '\\s+', ' ', 'g')), 16));
  words text := send_it.plain_name(tidy);
begin
  if tidy !~ '[[:alnum:]]' or tidy ~ '(?<![0-9])14[^a-zA-Z0-9]?88(?![0-9])' or exists (select 1 from send_it.blocked_words b where words ~ send_it.spell(b.word, b.whole)) then
    return 'Pilot ' || (1000 + abs(hashtext(who::text)::bigint) % 9000);
  end if;
  return tidy;
end $$;
revoke all on function send_it.spell(text, boolean), send_it.plain_name(text), send_it.clean_name(text, uuid) from public;
commit;
`);
  console.log(`names.sql: ${rows.length} words`);
});
