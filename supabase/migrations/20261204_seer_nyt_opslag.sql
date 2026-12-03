-- 20261204_seer_nyt_opslag.sql — INDBAKKEN UDVIDES TIL TAVLE-OPSLAG
-- (brugerens ønske 3/12: en tick boks ved creator boards "news and
-- announcements" — "inbox share"). Skaberen afmærker "Del til dine
-- følgere" på opslagstavlen; opslaget gemmes OG hver følger får en
-- besked i seer-indbakken. Samme model som film-delingen: skaberens
-- valg, deduplikeret, ingen auto-udsendelse, ingen svar.
--
-- DATAMODEL: seer_nyt får post_id (FK creator_posts, cascade) og en
-- check-constraint der kræver EXAKT ÉN af de to (film eller opslag).
-- Unique-regler bliver til to partial-indekser: én besked pr. følger
-- pr. film og én pr. følger pr. opslag.
--
-- KODEN FØR MIGRATION (graceful): RPC'en del_opslag_til_foelgere
-- mangler → BulletinBoard viser "gemt, men delingen fejlede"; indbak-
-- ke-listen pre-migration viser bare [ ]. Intet knækker.
--
-- VERIFIKATION (kør efter — 1-3 i SQL Editor, 4-6 udefra/anon):
--   1) select * from information_schema.columns
--        where table_name = 'seer_nyt';               -- 7 kolonner
--   2) select conname from pg_constraint
--        where conrelid = 'seer_nyt'::regclass and contype = 'c';
--        -- chk_seer_nyt_ekst (=1 af film_slug/post_id)
--   3) select proname, proacl from pg_proc
--        where proname = 'del_opslag_til_foelgere';   -- postgres +
--        service_role + authenticated, ALDRIG anon/public
--   4) anon-røgtest: POST /rest/v1/rpc/del_opslag_til_foelgere
--        {"p_post_id":"<uuid>"} → 42501
--   5) positiv: skaber skriver opslag med tick boksen → følgerens
--      /indbakke viser beskeden (opslag-tekst + skabernavn) og klik
--      navigerer til skaberprofilen; genklik (ny identisk opslag ->
--      NEJ: dedupen er pr. OPSLAG-id, ikke pr. tekst — to nye opslag
--      får hver sine beskeder, det er korrekt).
--   6) negative: tick boksen under pre-migration → pæn fejl-tekst,
--      opslaget er alligevel gemt.

-- 1) KOLONNEN + EXAKT-ÉN-REGLEN
alter table public.seer_nyt
  alter column film_slug drop not null;

alter table public.seer_nyt
  add column if not exists post_id uuid
    references public.creator_posts (id) on delete cascade;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_seer_nyt_ekst'
      and conrelid = 'public.seer_nyt'::regclass
  ) then
    alter table public.seer_nyt
      add constraint chk_seer_nyt_ekst
      check (num_nonnulls(film_slug, post_id) = 1);
  end if;
end $$;

-- 2) UNIQUE-REGLERNE — full-index'et bliver til to partial-indekser
--    (én pr. film, én pr. opslag; begge "idempotente genklik = no-op")
drop index if exists public.uq_seer_nyt_foelger_film;
create unique index if not exists uq_seer_nyt_film
  on public.seer_nyt (user_id, film_slug) where film_slug is not null;
create unique index if not exists uq_seer_nyt_post
  on public.seer_nyt (user_id, post_id) where post_id is not null;

-- 3) UPDATE-VAGTEN — post_id er nu et identitetsfelt på linje med
--    film_slug (create or replace: samme signatur).
create or replace function public.kun_laest_aendring()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.user_id is distinct from old.user_id
     or new.creator_id is distinct from old.creator_id
     or new.film_slug is distinct from old.film_slug
     or new.post_id is distinct from old.post_id
     or new.created_at is distinct from old.created_at then
    raise exception 'En besked kan kun faa read_at ændret';
  end if;
  return new;
end;
$$;

-- 4) DEL-KNAPPEN FOR OPSLAG — del_opslag_til_foelgere(p_post_id):
--    kaldes af BulletinBoard lige efter opslags-insert'et. Samme
--    tillidsmodel som film-RPC'en: ejerskab af tavlen tjekkes i SQL.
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
    on conflict (user_id, post_id) do nothing;

  get diagnostics delt = row_count;

  return jsonb_build_object('foelgere', total, 'delt', delt);
end;
$$;

-- 5) EXECUTE-GRANTS — kun authenticated (20260920-rutinen)
revoke execute on function public.del_opslag_til_foelgere(uuid) from public;
revoke execute on function public.del_opslag_til_foelgere(uuid) from anon;
grant execute on function public.del_opslag_til_foelgere(uuid) to authenticated;
