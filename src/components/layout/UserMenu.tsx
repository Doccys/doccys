"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

/**
 * Account state in the header.
 *
 * - Logged out: a discreet "Log ind" link next to the usual "Min profil"
 *   nav item, so the login page is always reachable.
 * - Logged in: replaces "Min profil" with a chip showing the user's
 *   avatar initial + username (metadata full_name — e-mailen vises
 *   aldrig). The dropdown holds "Min profil" and "Log ud".
 *
 * The logged-in state is read client-side (supabase.auth), so the header
 * always renders the logged-out version on the server and upgrades once
 * the browser has checked the session cookie.
 */
export default function UserMenu() {
  const navT = useTranslations("header");
  const authT = useTranslations("auth");
  const shareT = useTranslations("share");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const profileActive = pathname.startsWith("/profile");

  const [user, setUser] = useState<User | null>(null);
  // egen skaber-profil (hvis kontoen ejer én) — styrer om rullemenuen
  // viser "Udbetaling"-linket. creators er offentligt læsbar (RLS).
  const [creatorHandle, setCreatorHandle] = useState<string | null>(null);
  // ulæste beskeder i seer-indbakken ("Nyt fra dem du følger") —
  // tælleren læses ved login/åbning (egen rækker via RLS); pre-
  // migration (tabellen mangler) lander 0 og badge-blad forsvinder.
  const [ulaestNyt, setUlaestNyt] = useState(0);
  // brugerens henvisningskode (RLS: egen række) — bruges af
  // "Del min profil"-punktet, der kopierer profil-linket med koden.
  const [refCode, setRefCode] = useState<string | null>(null);
  const [profileLinkCopied, setProfileLinkCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const supabase = createClient();

    // Initial read + live updates so login/logout anywhere in the app
    // is reflected immediately in the header.
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
    });
    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      },
    );
    return () => subscription.subscription.unsubscribe();
  }, []);

  // Håndtaget hentes ved login/udvidet men ikke ved logud-signal —
  // nulstilles i stedet her, så et link aldrig overlever sessionen.
  useEffect(() => {
    if (!user) {
      setCreatorHandle(null);
      return;
    }
    const supabase = createClient();
    supabase
      .from("creators")
      .select("handle")
      .eq("owner_user_id", user.id)
      .maybeSingle()
      .then(({ data }) => setCreatorHandle(data?.handle ?? null));
    // henvisningskoden til "Del min profil" — egen række (RLS); null
    // hvis konten endnu ikke har besøgt profilen (koden oprettes lazy dér)
    void supabase
      .from("user_referral_codes")
      .select("code")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => setRefCode(data?.code ?? null));
  }, [user]);

  // Ulæste i indbakken — læses ved login, ved menuen åbnes OG ved
  // hver rute-ændring (brugerens fandt 3/12: badge'en stod "1" efter
  // et besked-klik; tælleren skal følge navigationen, fx tilbage fra
  // /indbakke, uden at menuen skal åbnes først). Sletting af beskeder
  // (IndbakkeListe) udsender "seer-nyt-aendret" — samme handler.
  useEffect(() => {
    if (!user) return;
    const laesTaeller = () => {
      const supabase = createClient();
      void supabase
        .from("seer_nyt")
        .select("read_at", { count: "exact", head: true })
        .eq("user_id", user.id)
        .is("read_at", null)
        .then(({ count, error }) => {
          if (error) {
            setUlaestNyt(0); // pre-migration/fejl = intet badge
            return;
          }
          setUlaestNyt(count ?? 0);
        });
    };
    laesTaeller();
    try {
      window.addEventListener("seer-nyt-aendret", laesTaeller);
      return () => window.removeEventListener("seer-nyt-aendret", laesTaeller);
    } catch {
      // ingen window i miljøet — tælleren lever kun på navigation
    }
  }, [user, open, pathname]);

  // Close the dropdown on clicks outside (same pattern as LanguageSwitcher).
  useEffect(() => {
    if (!open) return;
    const handleClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  const signOut = async () => {
    setBusy(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    setOpen(false);
    setUser(null);
    router.refresh();
    setBusy(false);
  };

  if (!user) {
    return (
      <div className="flex items-center gap-4">
        <Link
          href="/login"
          className="text-xs tracking-wide text-champagne transition-colors hover:text-bone"
        >
          {authT("login")}
        </Link>
        {/* "Min profil" skjules paa mobil (pladsen er trang, og footeren
            linker allerede dertil) — kun "Log ind" staar tilbage. */}
        <Link
          href="/profile"
          className={`hidden text-xs tracking-wide transition-colors sm:block ${
            profileActive
              ? "text-champagne"
              : "text-ash hover:text-bone"
          }`}
        >
          {navT("nav.profile")}
        </Link>
      </div>
    );
  }

  // Brugernavnet fra metadata med generisk fallback for konti uden navn
  // (oprettet før feltet kom til) — e-mailen vises aldrig i headeren.
  const displayName =
    (user.user_metadata?.full_name as string | undefined)?.trim() ||
    authT("fallbackName");
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-md border border-smoke bg-onyx px-2 py-1 transition-colors hover:border-champagne/40"
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full border border-champagne/50 text-[10px] font-medium text-champagne">
          {initial}
        </span>
        <span className="max-w-20 truncate text-xs text-bone sm:max-w-28">
          {displayName}
        </span>
        <svg
          viewBox="0 0 12 12"
          className={`h-2.5 w-2.5 text-ash transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        >
          <path
            d="M2 4.5 L6 8.5 L10 4.5"
            stroke="currentColor"
            strokeWidth="1.4"
            fill="none"
          />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 min-w-52 rounded-lg border border-smoke bg-onyx py-1 shadow-xl shadow-black/50"
        >
          <div className="border-b border-smoke/60 px-4 py-2.5">
            <p className="text-[10px] uppercase tracking-widest text-ash">
              {authT("loggedInAs")}
            </p>
            <p className="truncate text-xs text-bone">{displayName}</p>
          </div>
          <Link
            href="/profile"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block px-4 py-2 text-xs text-ash transition-colors hover:bg-smoke/30 hover:text-bone"
          >
            {navT("nav.profile")}
          </Link>
          {/* Seer-indbakken ("Nyt fra dem du følger", 3/12): individuelt
              menupunkt fra start (brugerens ønske) — sidens tom-tilstand
              håndterer selv konti uden følger. Badge = ulæste. */}
          <Link
            href="/indbakke"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center justify-between gap-3 px-4 py-2 text-xs text-ash transition-colors hover:bg-smoke/30 hover:text-bone"
          >
            {navT("nav.inbox")}
            {ulaestNyt > 0 && (
              <span className="rounded-full bg-champagne px-1.5 py-0.5 text-[10px] font-medium text-noir">
                {ulaestNyt}
              </span>
            )}
          </Link>
          {/* Del min profil (under "Min profil" — brugerens ønske 14/
              11): kopierer skaberprofil-linket med henvisnings-koden.
              Kun for konti med egen skaber-profil, som Udbetaling. */}
          {creatorHandle && (
            <button
              type="button"
              role="menuitem"
              onClick={async () => {
                const url = `${window.location.origin}/${locale}/creator/${creatorHandle}${refCode ? `?ref=${refCode}` : ""}`;
                try {
                  await navigator.clipboard.writeText(url);
                  setProfileLinkCopied(true);
                  window.setTimeout(() => setProfileLinkCopied(false), 2000);
                } catch {
                  // kopi kan være nægtet (ældre apps) — fald tilbage til
                  // at navigere til profilen, hvor Del-rækken står øverst
                  setOpen(false);
                  router.push(`/creator/${creatorHandle}`);
                }
              }}
              className="block w-full px-4 py-2 text-left text-xs text-ash transition-colors hover:bg-smoke/30 hover:text-bone"
            >
              {profileLinkCopied
                ? shareT("copied")
                : navT("nav.shareProfile")}
            </button>
          )}
          <Link
            href="/creator/studio"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block px-4 py-2 text-xs text-ash transition-colors hover:bg-smoke/30 hover:text-bone"
          >
            {navT("nav.creator")}
          </Link>
          {/* Klubstuen (Legende-gaven, 12/11): synligt for ALLE
              indloggede — døren på /klubben håndterer adgang selv
              (låst dør m. offentlige tal for under-Legender). */}
          <Link
            href="/klubben"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block px-4 py-2 text-xs text-ash transition-colors hover:bg-smoke/30 hover:text-bone"
          >
            {navT("nav.klub")}
          </Link>
          {/* direkte vej til udbetaling (ankret til panelet) — kun for
              konti der ejer en skaber-profil, andre ser intet punkt */}
          {creatorHandle && (
            <Link
              href={`/creator/${creatorHandle}#udbetaling`}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="block px-4 py-2 text-xs text-ash transition-colors hover:bg-smoke/30 hover:text-bone"
            >
              {navT("nav.payout")}
            </Link>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={signOut}
            disabled={busy}
            className="block w-full px-4 py-2 text-left text-xs text-ash transition-colors hover:bg-smoke/30 hover:text-bone disabled:opacity-50"
          >
            {authT("logout")}
          </button>
        </div>
      )}
    </div>
  );
}