-- 20261204b_seer_nyt_conflict.sql — FIX: ON CONFLICT kan ikke udlede
-- PARTIAL-indeks uden reglen (42P10: "no unique or exclusion
-- constraint matching the ON CONFLICT specification"). 20261204 lavede
-- unik-indekserne om til partial (where film_slug/post_id is not
-- null), hvor del_til_foelgere og del_opslag_til_foelgere derfor
-- fejlede ved insert -> BulletinBoard's "delingen fejlede"-note
-- (20261203's index var FULL, derfor virkede film-delingen til
-- migration 2 landede). Fix: begge create or replace med eksplisit
-- index-prædikat i ON CONFLICT-linjen. Eller identisk ellers.
--
-- VERIFIKATION:anon-røgtest stadig 42501 på begge RPC'er; positiv
-- test i sitet: opslag m. tick boksen -> "Sendt til dine følgere" og
-- række i test-følgerens /indbakke.

create or replace function public.del_til_foelgere(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  c_id text;
  total int;
  delt int;
begin
  select id into c_id from public.creators
    where owner_user_id = auth.uid()
    limit 1;
  if c_id is null then
    raise exception 'Kun skabere kan dele til følgerne';
  end if;

  if not exists (
    select 1 from public.documentaries
      where slug = p_slug
        and owner_user_id = auth.uid()
        and status = 'published'
  ) then
    raise exception 'Kun egne publicerede film kan deles til følgerne';
  end if;

  select count(*) into total
    from public.creator_followers
    where creator_id = c_id;

  insert into public.seer_nyt (user_id, creator_id, film_slug)
    select f.user_id, c_id, p_slug
      from public.creator_followers f
      where f.creator_id = c_id
    on conflict (user_id, film_slug) where film_slug is not null do nothing;

  get diagnostics delt = row_count;

  return jsonb_build_object('foelgere', total, 'delt', delt);
end;
$$;

create or replace function public.del_opslag_til_foelgere(p_post_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  c_id text;
  total int;
  delt int;
begin
  select id into c_id from public.creators
    where owner_user_id = auth.uid()
    limit 1;
  if c_id is null then
    raise exception 'Kun skabere kan dele til følgerne';
  end if;

  if not exists (
    select 1 from public.creator_posts
      where id = p_post_id
        and creator_id = c_id
  ) then
    raise exception 'Kun eget opslag kan deles til følgerne';
  end if;

  select count(*) into total
    from public.creator_followers
    where creator_id = c_id;

  insert into public.seer_nyt (user_id, creator_id, post_id)
    select f.user_id, c_id, p_post_id
      from public.creator_followers f
      where f.creator_id = c_id
    on conflict (user_id, post_id) where post_id is not null do nothing;

  get diagnostics delt = row_count;

  return jsonb_build_object('foelgere', total, 'delt', delt);
end;
$$;

-- grants gentaget (idempotent — create or replace rører ikke proacl,
-- men hold linjen så filen kan køres alene)
revoke execute on function public.del_til_foelgere(text) from public;
revoke execute on function public.del_til_foelgere(text) from anon;
grant execute on function public.del_til_foelgere(text) to authenticated;

revoke execute on function public.del_opslag_til_foelgere(uuid) from public;
revoke execute on function public.del_opslag_til_foelgere(uuid) from anon;
grant execute on function public.del_opslag_til_foelgere(uuid) to authenticated;
