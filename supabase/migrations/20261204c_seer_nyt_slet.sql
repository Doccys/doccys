-- 20261204c_seer_nyt_slet.sql — SLETNING AF EGENE BESKEDER (brugerens
-- ønske 3/12: "slette news når man har læst dem"). Indtil nu var der
-- INGEN delete-policy (sletning = dashboard-arbejde); nu kan seeren
-- rydde sine egne rækker fra /indbakke (X-knappen, optimistisk UI).
-- Rækken forsvinder helt fra DB'en: deler skaberen samme film/opslag
-- igen, kan en NY besked opstå (unique-indexet ser kun levende
-- rækker) — det er korrekt adfærd, "slet" = "ryd min indbakke".
--
-- SIKKERHED: delete-policy med using (user_id = auth.uid()) — en
-- bruger kan kun slette EGENE rækker; update-vagten (kun read_at)
-- afskærmer stadig identitetsfelterne, og der findes fortsat ingen
-- insert-policy (skrivning KUN via RPC'erne).
--
-- VERIFIKATION (kør efter):
--   1) select policyname from pg_policies
--        where tablename = 'seer_nyt';   -- laese_egne_nyt,
--        maerke_egne_laest, slet_egne_nyt (3 policies)
--   2) sitet: X-knappen på /indbakke → rækken forsvinder (optimistisk)
--      og badge-tælleren følger med ved event; SQL Editor: rækken er
--      væk (select count from seer_nyt where user_id = <uid>).

drop policy if exists "slet_egne_nyt" on public.seer_nyt;
create policy "slet_egne_nyt" on public.seer_nyt
  for delete using (user_id = auth.uid());
