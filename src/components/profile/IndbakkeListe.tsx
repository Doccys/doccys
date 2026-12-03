"use client";

import { useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import type { NytBesked } from "@/lib/data/indbakke";

/**
 * Indbakke-listen (seer-indbakken). Klik på en besked: markerer den
 * læst (egen række via RLS — browser-klienten, SaveFilmButton-
 * mønsteret, ingen API-rute) og navigerer til filmen. Beskeder er
 * rent meddelelser: der er ingen svar-mulighed, ingen tråde.
 *
 * Pre-migration (tabellen mangler) har serveren allerede givet
 * beskeder = [ ] — siden viser den pæne tom-tilstand.
 */
export default function IndbakkeListe({
  beskeder,
  indlogget,
}: {
  beskeder: NytBesked[];
  indlogget: boolean;
}) {
  const t = useTranslations("indbakke");
  const authT = useTranslations("auth");
  const locale = useLocale();
  const router = useRouter();
  // klik-feedback: rækken blinker champagne et kort øjeblik, SÅ
  // navigeres der (brugerens ønske 3/12: klikket føltes reaktionstødt,
  // da markeringen ellers kun ses ved næste indbakke-besøg)
  const [flashId, setFlashId] = useState<string | null>(null);

  if (beskeder.length === 0) {
    return (
      <div className="mt-10 rounded-xl border border-smoke bg-onyx px-6 py-8 text-center">
        <p className="font-display text-lg text-bone">{t("emptyTitle")}</p>
        <p className="mt-2 text-sm leading-relaxed text-ash">
          {indlogget ? t("emptyHint") : t("guestHint")}
        </p>
        {indlogget ? (
          <Link
            href="/creators"
            className="mt-4 inline-block rounded-full border border-champagne/50 px-4 py-2 text-xs tracking-wide text-champagne transition-colors hover:bg-champagne/10"
          >
            {t("emptyCta")}
          </Link>
        ) : (
          <Link
            href="/login"
            className="mt-4 inline-block rounded-full border border-champagne/50 px-4 py-2 text-xs tracking-wide text-champagne transition-colors hover:bg-champagne/10"
          >
            {authT("login")}
          </Link>
        )}
      </div>
    );
  }

  function markLaest(id: string) {
    try {
      const supabase = createClient();
      // ild og glem: navigationen kan udløse før svaret lander; DB-en
      // har allerede modtaget opdateringen (egen række via RLS).
      // Fejlen logges, så et svigtende klik kan ses i konsollen
      // (badge'en ville ellers stå stædig uden en synlig årsag).
      supabase
        .from("seer_nyt")
        .update({ read_at: new Date().toISOString() })
        .eq("id", id)
        .then(({ error }) => {
          if (error) console.warn("markLaest:", error.message);
        });
    } catch (err) {
      console.warn("markLaest:", err);
      // intet browser-klient-miljø — navigationen virker stadig
    }
  }

  function besoedHref(b: NytBesked): string {
    if (b.type === "film" && b.filmSlug) return `/watch/${b.filmSlug}`;
    // opslingen bor på skaberprofilens tavle; handle mangler → listen
    return b.creatorHandle ? `/creator/${b.creatorHandle}` : "/creators";
  }

  function beskedOverst(b: NytBesked): string {
    if (b.type === "opslag" && b.opslagTekst) {
      // første linje, kortet
      const linje = b.opslagTekst.split("\n")[0].trim();
      return linje.length > 90 ? `${linje.slice(0, 90)}…` : linje;
    }
    return b.filmTitle ?? "";
  }

  return (
    <ul className="mt-10 space-y-3">
      {beskeder.map((b) => (
        <li key={b.id}>
          <Link
            href={besoedHref(b)}
            onClick={(e) => {
              e.preventDefault();
              if (flashId === b.id) return; // dobbeltklik = én reaktion
              setFlashId(b.id);
              markLaest(b.id);
              window.setTimeout(() => router.push(besoedHref(b)), 300);
            }}
            className={`flex items-center gap-4 rounded-xl border bg-onyx px-5 py-4 transition-colors duration-150 hover:border-champagne/40 ${
              flashId === b.id
                ? "border-champagne bg-champagne/15"
                : b.laest
                  ? "border-smoke"
                  : "border-champagne/30"
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                b.laest ? "bg-transparent ring-1 ring-smoke" : "bg-champagne"
              }`}
            />
            <span className="min-w-0 flex-1">
              {b.type === "opslag" && (
                <span className="mb-0.5 block text-[10px] uppercase tracking-[0.2em] text-champagne/70">
                  {t("typeOpslag")}
                </span>
              )}
              <span className="block truncate text-sm text-bone">
                {beskedOverst(b)}
              </span>
              <span className="mt-0.5 block truncate text-xs text-ash">
                {b.creatorName}
                {` · ${new Date(b.createdAt).toLocaleDateString(locale, {
                  day: "numeric",
                  month: "short",
                })}`}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
