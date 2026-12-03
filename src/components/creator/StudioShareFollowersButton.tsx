"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";

/**
 * "Del til dine følgere"-knappen i studiet (brugerens beslutninger
 * 3/12): skaberens annoncerings-knap for en PUBLICERET film. Et klik
 * opretter én besked pr. følger i seer-indbakken via del_til_foelgere
 * (security definer: ejerskab + published + fanout håndhæves i SQL —
 * klienten kan ikke lyve). Identiklik er et stille no-op (unique-
 * index pr. følger+film): svaret {delt: 0, foelgere: > 0} læses som
 * "allerede delt".
 *
 * GRACEFUL: pre-migration (RPC mangler) → pæn fejl-tekst, ingen crash.
 */
export default function StudioShareFollowersButton({
  slug,
}: {
  slug: string;
}) {
  const t = useTranslations("creatorStudio");
  const [tilstand, setTilstand] = useState<
    "idle" | "busy" | "delt" | "allerede" | "ingen" | "fejl"
  >("idle");
  const [antal, setAntal] = useState(0);

  async function del() {
    setTilstand("busy");
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("del_til_foelgere", {
        p_slug: slug,
      });
      if (error) throw new Error(error.message);
      const foelgere = Number(
        (data as { foelgere: number | null })?.foelgere ?? 0,
      );
      const delt = Number((data as { delt: number | null })?.delt ?? 0);
      setAntal(foelgere);
      setTilstand(delt > 0 ? "delt" : foelgere === 0 ? "ingen" : "allerede");
    } catch {
      setTilstand("fejl");
    }
  }

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void del()}
          disabled={tilstand !== "idle"}
          className={
            tilstand === "delt"
              ? "rounded-full bg-champagne px-4 py-2 text-xs font-medium text-noir"
              : "rounded-full border border-champagne/50 px-4 py-2 text-xs tracking-wide text-champagne transition-colors hover:bg-champagne/10"
          }
        >
          {tilstand === "busy"
            ? t("shareFollowersSending")
            : tilstand === "delt"
              ? t("shareFollowersShared")
              : tilstand === "allerede"
                ? t("shareFollowersAlready")
                : t("shareFollowers")}
        </button>
        <span className="text-xs leading-relaxed text-ash/70">
          {t("shareFollowersHint")}
        </span>
      </div>
      {tilstand === "delt" && (
        <p className="mt-2 text-xs text-champagne/90">
          {t("shareFollowersCount", { count: antal })}
        </p>
      )}
      {tilstand === "ingen" && (
        <p className="mt-2 text-xs text-ash/70">{t("shareFollowersZero")}</p>
      )}
      {tilstand === "fejl" && (
        <p className="mt-2 text-xs text-ash/70">{t("shareFollowersFailed")}</p>
      )}
    </div>
  );
}
