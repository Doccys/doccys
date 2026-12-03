import { getTranslations } from "next-intl/server";
import StudioDeleteFilmButton from "@/components/creator/StudioDeleteFilmButton";
import StudioSubtitleGenerator from "@/components/creator/StudioSubtitleGenerator";
import StudioTrailerGenerator from "@/components/creator/StudioTrailerGenerator";
import StudioShareRow from "@/components/creator/StudioShareRow";
import StudioShareFollowersButton from "@/components/creator/StudioShareFollowersButton";
import StudioRetentionChart from "@/components/creator/StudioRetentionChart";
import { getFilmSubtitleStatuses } from "@/lib/data/subtitles";
import { getFilmTrailerStatus } from "@/lib/data/trailers";
import { getFilmRetention, RETENTION_MIN_SESSIONS } from "@/lib/data/retention";
import { LOCALE_LANGUAGE_NAMES } from "@/lib/i18n/languageNames";
import type { Documentary } from "@/lib/types";

/** Antal platformssprog = publiceringskravets tæller (13 —
 *  trg_publiceringskrav; hold i trit med PLATFORM_LOCALES). */
const PLATFORM_LOCALE_COUNT = Object.keys(LOCALE_LANGUAGE_NAMES).length;

/**
 * Skaberens egen film-liste i studiet — inklusiv kladder, som er
 * usynlige alle andre steder i app'en. Preview afspilles direkte
 * fra den public bucket-URL (drafts har ingen watch-side — anti-
 * fraud-sessioner kan dermed aldrig sættes på en kladde).
 */
export default async function StudioFilmList({ films }: { films: Documentary[] }) {
  const t = await getTranslations("creatorStudio");

  if (films.length === 0) {
    return (
      <p className="rounded-xl border border-smoke bg-onyx px-6 py-8 text-sm leading-relaxed text-ash">
        {t("empty")}
      </p>
      );
  }

  // Undertekst-, trailer- OG retention-data hentes pr. film her —
  // ét Promise.all til knapper, badges, sletning og grafen. Kun
  // ejeren ser studiet, så alle rækker (også failed med fejlbesked)
  // er relevante her.
  const filmsWithExtras = await Promise.all(
    films.map(async (film) => ({
      film,
      subtitleStatuses: await getFilmSubtitleStatuses(film.slug),
      trailerStatus: await getFilmTrailerStatus(film.slug),
      retention: await getFilmRetention(film.slug),
    })),
  );

  return (
    <ul className="space-y-4">
      {filmsWithExtras.map(({ film, subtitleStatuses, trailerStatus, retention }) => {
        const draft = film.status === "draft";
        const statusByLocale = new Map(
          subtitleStatuses.map((entry) => [entry.locale, entry]),
        );
        const subtitleVttUrls = subtitleStatuses
          .map((entry) => entry.vttUrl)
          .filter((url): url is string => url !== null);
        const subtitlesReady = subtitleStatuses.filter(
          (entry) => entry.status === "ready",
        ).length;
        return (
          <li
            key={film.id}
            className="rounded-lg border border-smoke bg-onyx p-5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <p className="font-medium text-bone">
                {film.title}{" "}
                <span className="text-ash/70">({film.year})</span>
              </p>
              <span
                className={`rounded-full border px-3 py-1 text-xs ${
                  draft
                    ? "border-smoke text-ash"
                    : "border-champagne/60 text-champagne"
                }`}
              >
                {draft ? t("statusDraft") : t("statusPublished")}
              </span>
            </div>

            <video
              src={film.videoUrl}
              poster={film.posterUrl ?? undefined}
              controls
              playsInline
              preload="metadata"
              className="mt-4 aspect-video w-full max-w-xl rounded-lg border border-smoke"
            />

            {/* Undertekster: AI-pipelinen pr. film — sprog-badges
                (kode, ikke oversatte navne — koderne er genkendelige
                på alle sprog) + generér-knap. Intro-teksten nævner
                filmens TALESPROG: pipelinen skriver lyden af på
                det sprog og oversætter derfra til alle andre. */}
            <div className="mt-4 max-w-xl">
              <p className="text-xs uppercase tracking-[0.3em] text-ash">
                {t("subtitlesHeading")}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ash/70">
                {t("subtitlesIntro", {
                  language:
                    LOCALE_LANGUAGE_NAMES[film.spokenLanguage] ??
                    film.spokenLanguage,
                })}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {Object.keys(LOCALE_LANGUAGE_NAMES).map((locale) => {
                  const entry = statusByLocale.get(locale);
                  const statusText = !entry
                    ? t("subtitlesMissing")
                    : entry.status === "ready"
                      ? t("subtitlesReady")
                      : entry.status === "failed"
                        ? t("subtitlesFailed")
                        : t("subtitlesProcessing");
                  const badgeClass = !entry
                    ? "border-smoke text-ash/70"
                    : entry.status === "ready"
                      ? "border-champagne/60 text-champagne"
                      : entry.status === "failed"
                        ? "border-red-400/60 text-red-400"
                        : "border-smoke text-ash";
                  return (
                    <span
                      key={locale}
                      title={
                        entry?.error ??
                        LOCALE_LANGUAGE_NAMES[locale] ??
                        locale
                      }
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] ${badgeClass}`}
                    >
                      {locale.toUpperCase()} · {statusText}
                    </span>
                  );
                })}
              </div>
              <StudioSubtitleGenerator
                slug={film.slug}
                hasExisting={subtitleStatuses.length > 0}
                required={draft && subtitlesReady < PLATFORM_LOCALE_COUNT}
              />
            </div>

            {/* Trailer: 90 sekunder af filmen som gratis smagsprøve —
                det er det, gæster ser bag paywallen, og det, der
                vises som video-kort, når filmen deles. */}
            <StudioTrailerGenerator
              slug={film.slug}
              status={trailerStatus}
              required={draft && trailerStatus?.status !== "ready"}
            />

            {/* Retention: drop-off pr. decil — hvor langt seerne
                kom. Ejer-privat RPC (getFilmRetention afviser alle
                andre); grafen tegnes kun med statistisk grundlag
                (samme >= 5-tærskel som færdigheds-badget), ellers
                en diskret bemærkning. Seeded film uden ejer-data
                lander også her — RPC'en afviser dem. */}
            <div className="mt-4 max-w-xl">
              <p className="text-xs uppercase tracking-[0.3em] text-ash">
                {t("retentionHeading")}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ash/70">
                {t("retentionIntro")}
              </p>
              {retention && retention.sessions >= RETENTION_MIN_SESSIONS ? (
                <StudioRetentionChart retention={retention} />
              ) : (
                <p className="mt-3 text-xs text-ash/70">
                  {t("retentionEmpty")}
                </p>
              )}
            </div>

            {/* Del & indlejr — kun for publicerede film: kladder har
                intet offentligt watch-link at dele. */}
            {!draft && <StudioShareRow slug={film.slug} title={film.title} />}

            {/* Del til følgere (seer-indbakken): skaberens annoncerings-
                knap. Kun publicerede — RPC'en afviser kladder server-
                side; kladder viser derfor overhovedet ikke knappen.
                Pre-migration viser klikket pæn fejl-tekst (graceful). */}
            {!draft && <StudioShareFollowersButton slug={film.slug} />}

            {draft && (
              <div className="mt-4 max-w-xl">
                {/* Review-ventetid (brugerens ønske 14/11): skaberen skal
                    høre, HVORFOR der kan gå dage — ellers læses kladden
                    som "ødelagt eller ignoreret". Fristen er kurateringens
                    filter: spam og reklamer filtreres af. */}
                <p className="rounded-lg border border-smoke/70 bg-onyx px-4 py-3 text-xs leading-relaxed text-ash/80">
                  {t("reviewNote")}
                </p>
              </div>
            )}
            {draft && (
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1">
                <StudioDeleteFilmButton
                  documentaryId={film.id}
                  videoUrl={film.videoUrl}
                  bunnyVideoId={film.bunnyVideoId}
                  posterUrl={film.posterUrl}
                  subtitleVttUrls={subtitleVttUrls}
                  trailerUrl={trailerStatus?.trailerUrl ?? null}
                  trailerBunnyVideoId={
                    trailerStatus?.trailerBunnyVideoId ?? null
                  }
                />
                <span className="text-xs text-ash/70">{t("draftNote")}</span>
                {/* Publiceringskravet håndhæves af DB-triggeren
                    trg_publiceringskrav (20260923_publiceringskrav.sql)
                    — redaktionen kan ikke udgive filmen uden 13
                    ready-undertekster + ready-trailer. Denne linje
                    fortæller creatoren HVORFOR filmen ikke er live. */}
                <span className="text-xs text-champagne/80">
                  {t("publishGateNote")}
                </span>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}