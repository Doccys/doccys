-- 20261203_seer_indbakke.sql — SEER-INDBAKKEN: "Nyt fra dem du følger"
-- (brugerens beslutninger 3/12: indbakke PÅ SIDET (aldri e-mail — folk
-- bruger deres private mailbokse og føler spam) · KUN fil-publiceringer
-- · skaberen vælger SELV hvornår noget deles via knappen
-- "Del til dine følgere" i studiet — cron-tjek dissolveret: ingen auto-
-- notifikationer, det er skaberens annoncerings-knap).
--
-- MODEL: seer_nyt = en besked-ligger pr. (følger, film). Unique-index
-- (user_id, film_slug) betyder: samme film kan max dele ÉN gang til
-- samme person, selv over måneder — genklik er et stille no-op.
-- Indbakken er KUN meddelelser: ingen svar-mulighed, ingen tråde,
-- ingen synlighed mellem følgerne (hver række er ejer-privat).
--
-- TILLIDSMODEL: del_til_foelgere(p_slug) er security definer og gør
-- ALLE tjek i SQL: kaldende ejer en skaber-profil · filmen ejer (owner_
-- user_id = auth.uid()) · filmen er 'published' (kladder kan aldrig
-- lække) · følgerne læses fra creator_followers. Klienten kan ikke
-- lyve om ejerskab, publiceringsstatus eller modtager-listen. Insert
-- sker i RPC'en; browser-klienter kan ALDRIG indsætte (ingen insert-
-- policy) — service role / security definer er den eneste skribent.
--
-- MODERATION (redaktions-arbejdsgang — sletning af spam-beskeder ved
-- brok; der findes ingen delete-policy for brugere):
--   delete from seer_nyt where film_slug = '<slug>';
--   delete from seer_nyt where creator_id = '<id>';
--
-- KODEN FØR MIGRATION (graceful, flair-mønsteret): seer_nyt er
-- PGRST205 for browser-klienten → ingen badge, tom indbakke-side med
-- følg-CTA; del_til_foelgere-missing → knappen viser pæn fejl. Intet
-- knækker, og menupunktet "Indbakke" kan ligge fra dag 1.
--
-- VERIFIKATION (kør efter — 1-3 i SQL Editor, 4-7 udefra/anon):
--   1) select * from information_schema.columns
--        where table_name = 'seer_nyt';               -- 6 kolonner
--   2) select proname, proacl from pg_proc where proname in
--        ('del_til_foelgere');                        -- postgres +
--        service_role + authenticated, ALDRIG anon/public
--   3) tg-kontrol: select tgname, tgenabled from pg_trigger
--        where tgrelid = 'seer_nyt'::regclass;        -- kun_laest 'O'
--   4) anon-røgtest: GET /rest/v1/seer_nyt?select=id
--        → 200 [ ] (policyen afviser pænt — IKKE 500)
--   5) anon-røgtest: POST /rest/v1/rpc/del_til_foelgere {"p_slug":"x"}
--        → 42501 (permission denied)
--   6) negativ i begin/rollback (som postgres, set role authenticated
--      med en skaber-kontos uid er svært — brug i stedet sitet):
--      skaber trykker "Del til følgere" på en Kladde → 400-ish dansk
--      exception; på en publiceret film → {delt: <antal>, foelgere:
--      <samme>} og rækker dukker op i følgernes /indbakke.
--   7) duplikat: samme tryk igen → {delt: 0, foelgere: <samme>} og
--      INGEN nye rækker (unique-index).

-- 1) TABELLEN — besked-liggeren. read_at: null = ulæst; sættes af
--    seeren ved klik. Ingen updated_at (rækken redigeres aldrig af app').
create table if not exists public.seer_nyt (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null
    references auth.users (id) on delete cascade,      -- kontosletning rydder beskederne
  creator_id text not null
    references public.creators (id) on delete cascade, -- skaberprofil slettet → beskederne med
  film_slug text not null
    references public.documentaries (slug) on delete cascade, -- film trukket → beskeden udløber med
  created_at timestamptz not null default now(),
  read_at timestamptz
);

-- ÉN besked pr. (følger, film) — skaberens genklik er no-op (DB-
-- håndhævelse, ikke klik-logik; TOCTOU-vagt + idempotens i én)
create unique index if not exists uq_seer_nyt_foelger_film
  on public.seer_nyt (user_id, film_slug);

alter table public.seer_nyt enable row level security;

-- 2) POLICIES — følgeren læser og markerer læst på EGENE rækker;
--    ingen anden kan se/skrive/slette noget. INGEN insert-policy:
--    skrivene sker KUN via del_til_foelgere (security definer);
--    anon/authenticated meddirekte PostgREST-insert får 42501.
drop policy if exists "laese_egne_nyt" on public.seer_nyt;
create policy "laese_egne_nyt" on public.seer_nyt
  for select using (user_id = auth.uid());

drop policy if exists "maerke_egne_laest" on public.seer_nyt;
create policy "maerke_egne_laest" on public.seer_nyt
  for update using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- NB: INGEN delete/insert-policies — opret-siden er RPC'en, sletning
-- er cascade/kontsletning/redaktions-arbejde (vagt-blokken øverst).

-- 3) UPDATE-VAGTEN — identitetsfelterne er LÅST: en række kan kun
--    få read_at ændret (kun_pin_aendring-mønsteret). Policyen
--    begrænser updates til egne rækker; vagten bevarer integriteten
--    mod fremtidige app-fejl: en besked flytter aldrig skaber, film
--    eller tidspunkt.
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
     or new.created_at is distinct from old.created_at then
    raise exception 'En besked kan kun faa read_at ændret';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_seer_nyt_kun_laest on public.seer_nyt;
create trigger trg_seer_nyt_kun_laest
  before update on public.seer_nyt
  for each row execute function public.kun_laest_aendring();

revoke execute on function public.kun_laest_aendring() from public, anon, authenticated;

-- 4) DELE-KNAPPEN — del_til_foelgere(p_slug): skaberens annoncerings-
--    knap. Tjek + fanout i ÉN kald (RPC-mønstreren fra creator_tal).
--    Svar: {foelgere: <antal>, delt: <antal nyt oprettede rækker>};
--    delt = 0 med foelgere = 0 betyder ingen følgere endnu; delt = 0
--    med foelgere > 0 betyder allerede delt (unique-index no-op).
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
  -- kaldende skal EJE en skaber-profil
  select id into c_id from public.creators
    where owner_user_id = auth.uid()
    limit 1;
  if c_id is null then
    raise exception 'Kun skabere kan dele til følgerne';
  end if;

  -- filmen skal EJES af kaldende og være PUBLISHERET (kladder kan
  -- aldrig lække — selv ikke som kladde-preview til følgerne)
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
    on conflict (user_id, film_slug) do nothing;

  get diagnostics delt = row_count;

  return jsonb_build_object('foelgere', total, 'delt', delt);
end;
$$;

-- 5) EXECUTE-HULLET — 20260920-rutinen stoppede auto-grants på nye
--    funktioner; grants eksplícit, ALDRIG public/anon. Funktionen
--    afslører kun den kaldendes egne følger-tal (ejerskabs-tjek først
--    — en non-skaber rammer exception i stedet for et svar).
revoke execute on function public.del_til_foelgere(text) from public;
revoke execute on function public.del_til_foelgere(text) from anon;
grant execute on function public.del_til_foelgere(text) to authenticated;

-- 6) REALTIME — fuld rækkeidentitet (som klub/creator_posts), så en
--    senere live-badge kan abonnere på egen-user-row-events uden
--    stale "old"-felter. Klienten bruger den IKKE endnu (badge læses
--    ved menu-åbning; page-load listes server-side).
alter table public.seer_nyt replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'seer_nyt'
  ) then
    alter publication supabase_realtime add table public.seer_nyt;
  end if;
end $$;
