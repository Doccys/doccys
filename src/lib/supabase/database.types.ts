/**
 * Typede skemaer for Doccys' Supabase-tabeller.
 *
 * Spejler migrations-filerne i supabase/migrations/ 1:1. Når
 * skemaet ændres, kan filen regenereres med Supabase-CLI'et:
 *   npx supabase gen types --lang=typescript
 * (og tilpasses projektets navnerum), eller håndredigeres her.
 *
 * Bemærk: alle typer er `type`-aliasser (ikke `interface`) —
 * interfaces får ikke implicitte index-signaturer i TypeScript,
 * hvilket får supabase-js' GenericSchema-check til at kollapse,
 * så alle query-resultater types `never`.
 */

export type CreatorRow = {
  id: string;
  handle: string;
  name: string;
  /** dansk canonical tekst */
  bio: string;
  /** jsonb: { [locale]: text } — bio-oversættelser, dansk nøgle findes ikke */
  bio_i18n: unknown;
  founded_year: number;
  country: string;
  /** kontoen der ejer profilen; null = redaktionel/seedet skaber. Sættes af godkendelses-triggeren. */
  owner_user_id: string | null;
  created_at: string;
};

export type CreatorInsert = {
  id: string;
  handle: string;
  name: string;
  bio: string;
  bio_i18n?: unknown;
  founded_year: number;
  country: string;
  /** sættes normalt af triggeren — ikke af klienter */
  owner_user_id?: string | null;
  created_at?: string;
};

export type CreatorUpdate = {
  id?: string;
  handle?: string;
  name?: string;
  bio?: string;
  founded_year?: number;
  country?: string;
  owner_user_id?: string | null;
};

export type DocumentaryRow = {
  id: string;
  slug: string;
  title: string;
  /** dansk canonical tekst */
  synopsis: string;
  /** jsonb: { [locale]: text } — synopsis-oversættelser, dansk nøgle findes ikke */
  synopsis_i18n: unknown;
  year: number;
  duration_sec: number;
  genres: string[];
  creator_handle: string;
  gradient: string;
  video_url: string;
  /** Bunny Stream-videoens GUID (9/11-integrationen) — null = legacy
   *  Supabase-URL (seed-filmene forbliver i Supabase, bevidst) */
  bunny_video_id: string | null;
  /** filens størrelse i bytes — egress-estimatets grundlag (null = ukendt) */
  video_file_size_bytes: number | null;
  /** plakat-billede i film-posters — null = gradienten bruges */
  poster_url: string | null;
  total_views: number;
  total_completions: number;
  valid_completions: number;
  /** numeric returneres som string fra Postgres — mappes med Number() */
  payout_rate_usd: string;
  sort_order: number;
  /** ISO 639-1: sproget der tales i filmen — whisper-hint i undertekst-pipelinen */
  spoken_language: string;
  /** kladde/offentlig — nye uploads oprettes altid som 'draft' (RLS tvinger) */
  status: string;
  /** licens-accept pr. film: hvornår skaberen bekræftede klausulen
   *  (terms s11) — kun sat af POST /api/films, null = aldrig accepteret */
  license_accepted_at: string | null;
  /** licens-tekstversion ved accept ('2026-09-23' — følger terms-datoen) */
  license_version: string | null;
  /** AI-erklæring (20261122_ai_deklaration): true = filmens indhold
   *  indeholder AI-genereret materiale — skaberens egen erklæring,
   *  drevet af upload-formens checkbox */
  ai_declared: boolean;
  /** bevisets servertid — gemmes i BEGGE stater (false er også en erklæring) */
  ai_declared_at: string | null;
  /** erklæringens tekstversion ('2026-11-22' — følger AI_POLICY_VERSION) */
  ai_policy_version: string | null;
  created_at: string;
};

export type DocumentaryInsert = {
  id: string;
  slug: string;
  title: string;
  synopsis: string;
  synopsis_i18n?: unknown;
  year: number;
  duration_sec: number;
  genres: string[];
  creator_handle: string;
  gradient: string;
  video_url: string;
  /** sættes af POST /api/films ved Bunny-upload (null = legacy Supabase) */
  bunny_video_id?: string | null;
  /** sættes af POST /api/films (server-side; Bunny storageSize eller HEAD) */
  video_file_size_bytes?: number | null;
  poster_url?: string | null;
  total_views?: number;
  total_completions?: number;
  valid_completions?: number;
  payout_rate_usd?: string | number;
  sort_order?: number;
  /** ISO 639-1: sproget der tales i filmen — default 'da' (databasen) */
  spoken_language?: string;
  /** RLS tvinger 'draft' for skaber-oprettede rækker */
  status?: string;
  /** AI-erklæring pr. film (20261122_ai_deklaration) — POST /api/films gemmer beviset */
  ai_declared?: boolean;
  ai_declared_at?: string | null;
  ai_policy_version?: string | null;
  /** sættes af POST /api/films ved licens-accept (insert-policyn kræver den) */
  license_accepted_at?: string;
  license_version?: string;
  created_at?: string;
};

export type DocumentaryUpdate = {
  id?: string;
  slug?: string;
  title?: string;
  synopsis?: string;
  year?: number;
  duration_sec?: number;
  genres?: string[];
  creator_handle?: string;
  gradient?: string;
  video_url?: string;
  bunny_video_id?: string | null;
  video_file_size_bytes?: number | null;
  poster_url?: string | null;
  total_views?: number;
  total_completions?: number;
  valid_completions?: number;
  payout_rate_usd?: string | number;
  sort_order?: number;
  /** ISO 639-1: sproget der tales i filmen — whisper-hint i undertekst-pipelinen */
  spoken_language?: string;
  /** RLS: skaberen kan kun opdatere rækker med status = 'draft', og kun til 'draft' */
  status?: string;
  created_at?: string;
};

export type WatchHistoryRow = {
  id: string;
  user_id: string;
  documentary_slug: string;
  watched_at: string;
  /** numeric → string fra Postgres */
  progress_ratio: string;
  completed: boolean;
};

export type WatchHistoryInsert = {
  id?: string;
  user_id: string;
  documentary_slug: string;
  watched_at?: string;
  progress_ratio?: string | number;
  completed?: boolean;
};

export type WatchHistoryUpdate = {
  watched_at?: string;
  progress_ratio?: string | number;
  completed?: boolean;
};

export type SavedFilmRow = {
  user_id: string;
  documentary_slug: string;
  saved_at: string;
};

export type SavedFilmInsert = {
  user_id: string;
  documentary_slug: string;
  saved_at?: string;
};

export type SavedFilmUpdate = {
  saved_at?: string;
};

/* ---------- creator_applications ---------- */

export type CreatorApplicationRow = {
  id: string;
  /** altid ansøgerens egen konto — RLS håndhæver auth.uid() = user_id */
  user_id: string;
  name: string;
  handle: string;
  bio: string;
  founded_year: number;
  country: string;
  motivation: string;
  /** pending → approved/rejected (dashboard); afvist → pending igen (genafsendelse) */
  status: string;
  created_at: string;
  decided_at: string | null;
};

/** status udelades — databasens default er 'pending', og RLS afviser andet */
export type CreatorApplicationInsert = {
  id?: string;
  user_id: string;
  name: string;
  handle: string;
  bio: string;
  founded_year: number;
  country: string;
  motivation: string;
  created_at?: string;
};

/** kun relevant ved genafsendelse: RLS tvinger status tilbage til 'pending' */
export type CreatorApplicationUpdate = {
  name?: string;
  handle?: string;
  bio?: string;
  founded_year?: number;
  country?: string;
  motivation?: string;
  status?: string;
};

/* ---------- user_handles (reserverede @ tags) ---------- */

export type UserHandleRow = {
  /** én konto, ét tag — PK er user_id, så rækken forsvinder automatisk
   *  ved kontosletning (on delete cascade fra auth.users) */
  user_id: string;
  handle: string;
  created_at: string;
};

/** signup-ruten skriver som service role; profilens claim-form som sig
 *  selv (RLS: auth.uid() = user_id) */
export type UserHandleInsert = {
  user_id: string;
  handle: string;
  created_at?: string;
};

/** tag'et er uforanderligt, når det er valgt — der findes ingen update-sti */
export type UserHandleUpdate = never;

/* ---------- view_sessions (anti-fraud) ---------- */

export type ViewSessionRow = {
  id: string;
  documentary_slug: string;
  /** null = anonym seer; identiteten sættes altid server-side */
  user_id: string | null;
  /** jsonb: DeviceMetadata — alle felter bevares ustruktureret */
  device: unknown;
  started_at: string;
  ended_at: string | null;
  status: string;
  /** reelt sete sekunder — skrives af afregn_session, aldrig af klienter */
  watched_seconds: number;
  /** egress-skøn pr. session (sete sekunder × filbytes/længde) —
   *  skrives af validate-ruten; 0 = ikke skønnet eller ukendt størrelse */
  estimated_egress_bytes: number;
  /** jsonb: SessionVerdict (features, signals, modelVersion) */
  verdict: unknown;
};

export type ViewSessionInsert = {
  id?: string;
  documentary_slug: string;
  user_id?: string | null;
  device: unknown;
  started_at?: string;
  ended_at?: string | null;
  status?: string;
  watched_seconds?: number;
  estimated_egress_bytes?: number;
  verdict?: unknown;
};

export type ViewSessionUpdate = {
  ended_at?: string | null;
  status?: string;
  /** skrives kun af afregn_session (security definer) — aldrig direkte */
  watched_seconds?: number;
  /** egress-skøn — skrives af validate-ruten sammen med dommet */
  estimated_egress_bytes?: number;
  verdict?: unknown;
};

/* ---------- view_events (append-only rålog) ---------- */

export type ViewEventRow = {
  id: number;
  session_id: string;
  /** rækkefølgen hændelsen modtoges i — loggen sorteres aldrig om */
  seq: number;
  type: string;
  /** klientens ur, ms epoch — bevares uændret til jitter-analyse */
  client_timestamp: number;
  video_time_sec: number;
  /** jsonb: playbackRate, seekFrom/To, rå-felter fra klienten */
  payload: unknown;
};

export type ViewEventInsert = {
  session_id: string;
  seq: number;
  type: string;
  client_timestamp: number;
  video_time_sec: number;
  payload?: unknown;
};

/* ---------- comments ---------- */

export type CommentRow = {
  id: string;
  documentary_slug: string;
  /** null = historisk gæstekommentar — nye kræver en kendt konto */
  user_id: string | null;
  author_name: string;
  body: string;
  created_at: string;
  /** fremhævet af filmens creator-ejer (ét pr. film, DB-håndhævet) */
  pinned: boolean;
  /** svar-tråde: forældre-indlægget (null = topindlæg) */
  parent_id: string | null;
};

export type CommentInsert = {
  id?: string;
  documentary_slug: string;
  user_id?: string | null;
  author_name: string;
  body: string;
  created_at?: string;
  pinned?: boolean;
  parent_id?: string | null;
};

/** triggeren trg_comment_pin_kun låser alt undtagen pinned */
export type CommentUpdate = {
  pinned?: boolean;
};

/* ---------- comment_likes ---------- */

export type CommentLikeRow = {
  comment_id: string;
  /** aldrig null: likes kræver en logget-ind konto */
  user_id: string;
  liked_at: string;
};

export type CommentLikeInsert = {
  comment_id: string;
  user_id: string;
  liked_at?: string;
};

/** likes er insert/delete-only — de opdateres aldrig */
export type CommentLikeUpdate = never;

/* ---------- credit_ledger (append-only minut-saldo) ---------- */

export type CreditLedgerRow = {
  id: string;
  /** null = anonymiseret ved kontosletning (20260928_slet_konto) */
  user_id: string | null;
  /** positiv = kredit (køb/affiliate/admin), negativ = forbrug */
  seconds: number;
  reason: string;
  /** 'koeb:{purchaseId}' | 'affiliate:{purchaseId}' | 'forbrug:{sessionId}' | 'admin:{uuid}' */
  source_key: string;
  created_at: string;
};

/**
 * Insert/Update sker KUN via service-role (webhook) eller
 * security definer-RPC'er — der findes ingen klient-policy,
 * så Insert er `never` for app-klienter. Update-typen findes til
 * kontosletnings-rutens anonymisering (user_id = null).
 */
export type CreditLedgerInsert = never;
export type CreditLedgerUpdate = {
  user_id?: string | null;
};

/* ---------- credit_purchases (engangs-køb af minutpakker) ---------- */

export type CreditPurchaseRow = {
  id: string;
  /** null = anonymiseret ved kontosletning (20260928_slet_konto) */
  user_id: string | null;
  pack_id: string;
  minutes: number;
  /** USD BRUTTO (inkl. lokal moms) — den sendte Stripe-pris */
  price_usd: string;
  stripe_session_id: string;
  status: string;
  /** koderens ejer hvis købet indfri en affiliate-henvisning */
  referrer_user_id: string | null;
  /** faktureringsland (ISO 3166-1 alpha-2) fra Stripe — sættes af indfri_koeb ved 'paid' */
  billing_country: string | null;
  created_at: string;
  paid_at: string | null;
};

/** appen indsætter kun pending-rækker; paid/failed sker via webhook */
export type CreditPurchaseInsert = {
  id?: string;
  user_id: string;
  pack_id: string;
  minutes: number;
  price_usd: string | number;
  stripe_session_id: string;
  status?: string;
  referrer_user_id?: string | null;
  created_at?: string;
};

/**
 * Der findes ingen update-policy — typen findes for service-role:
 * webhook-ruten markerer udløbne køb 'failed', kontosletnings-
 * ruten anonymiserer (user_id = null).
 */
export type CreditPurchaseUpdate = {
  status?: string;
  user_id?: string | null;
};

/* ---------- user_referral_codes (affiliate) ---------- */

export type UserReferralCodeRow = {
  user_id: string;
  code: string;
  created_at: string;
};

export type UserReferralCodeInsert = {
  user_id: string;
  code: string;
  created_at?: string;
};

/** koden er permanent — der opdateres aldrig */
export type UserReferralCodeUpdate = never;

/* ---------- creator_payouts (manuelle udbetalinger) ---------- */

export type CreatorPayoutRow = {
  id: string;
  user_id: string;
  /** numeric → string fra Postgres — mappes med Number() */
  amount_usd: string;
  note: string | null;
  paid_at: string;
};

/** indsættes kun manuelt i dashboardet — aldrig af app-klienter */
export type CreatorPayoutInsert = never;

/** udbetalinger korrigeres aldrig fra app'en */
export type CreatorPayoutUpdate = never;

/* ---------- creator_payout_methods (selvbetjente bankoplysninger) ---------- */

export type CreatorPayoutMethodRow = {
  user_id: string;
  /** dansk bank: registreringsnummer — null hvis IBAN bruges */
  bank_reg_nr: string | null;
  bank_account_nr: string | null;
  /** udenlandsk konto — check-constraint kræver parret ELLER IBAN */
  iban: string | null;
  /** valgfri BIC/SWIFT — kun nødvendigt for konti uden for SEPA */
  bic: string | null;
  /** røres automatisk af trg_payout_method_touch ved UPDATE */
  updated_at: string;
};

export type CreatorPayoutMethodInsert = {
  user_id: string;
  bank_reg_nr?: string | null;
  bank_account_nr?: string | null;
  iban?: string | null;
  bic?: string | null;
  updated_at?: string;
};

export type CreatorPayoutMethodUpdate = {
  bank_reg_nr?: string | null;
  bank_account_nr?: string | null;
  iban?: string | null;
  bic?: string | null;
  updated_at?: string;
};

/* ---------- creator_payout_requests (selvbetjente udbetalinger) ---------- */

export type CreatorPayoutRequestRow = {
  id: string;
  user_id: string;
  /** numeric → string fra Postgres — mappes med Number(); >= 150 (DB-check) */
  amount_usd: string;
  /** 'pending' | 'paid' | 'rejected' — kun service role kan ændre */
  status: string;
  note: string | null;
  created_at: string;
  processed_at: string | null;
};

export type CreatorPayoutRequestInsert = {
  id?: string;
  user_id: string;
  amount_usd: string | number;
  status?: string;
  note?: string | null;
  created_at?: string;
  processed_at?: string | null;
};

/** ingen update-policy — status ændres kun i dashboardet */
export type CreatorPayoutRequestUpdate = never;

/* ---------- creator_posts (opslagstavle på creatorsiden) ---------- */

export type CreatorPostRow = {
  id: string;
  creator_id: string;
  /** 1..2000 tegn efter trim — håndhæves af check-constraint */
  body: string;
  /** fastgjort øverst på tavlen; ét pr. creator (partial unique index) */
  pinned: boolean;
  created_at: string;
  /** røres automatisk af trg_creator_post_touch ved UPDATE */
  updated_at: string;
};

export type KlubPostRow = {
  id: string;
  /** forfatteren af sig selv — RLS-politikken kræver Legende-status */
  user_id: string;
  /** 1..2000 tegn efter trim — håndhæves af check-constraint */
  body: string;
  /** fastgjort øverst; ét pr. væg (partial unique index) — dashboard-only */
  pinned: boolean;
  created_at: string;
};

export type KlubPostInsert = {
  /** forfatteren sættes altid eksplicit af den indskrivende klient */
  user_id: string;
  body: string;
  pinned?: boolean;
};

export type KlubPostUpdate = {
  body?: string;
  pinned?: boolean;
};

/* ---------- seer_nyt (seer-indbakken, 20261203) ---------- */

export type SeerNytRow = {
  id: string;
  /** modtageren — RLS læsning/markering kræver auth.uid() = user_id */
  user_id: string;
  /** TEXT — creators.id er ikke uuid */
  creator_id: string;
  /** film-deling: null på opslag-deling (chk_seer_nyt_ekst: exakt én) */
  film_slug: string | null;
  /** tavle-opslag-deling (20261204): null på film-deling */
  post_id: string | null;
  created_at: string;
  /** null = ulæst; sat af seeren ved klik */
  read_at: string | null;
};

/** updates via PostgREST kan kun ramme read_at (vagten afviser alt
 *  andet i hvert fald — typen gør loven klar allerede i UI'et) */
export type SeerNytUpdate = {
  read_at?: string | null;
};

export type NotifyWaitlistRow = {
  id: string;
  /** gemmes som indsendt — unique-index på lower(trim(email)) håndhæver
   *  én gang pr. mail uanset case; udlæsning KUN i dashboardet (RLS) */
  email: string;
  locale: string;
  created_at: string;
  /** sat af redaktionen, når mailen er sendt (liste-udsendelsen) */
  notified_at: string | null;
};

export type NotifyWaitlistInsert = {
  email: string;
  locale?: string;
};

export type CreatorPostInsert = {
  id?: string;
  creator_id: string;
  body: string;
  pinned?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type CreatorPostUpdate = {
  body?: string;
  pinned?: boolean;
  /** sættes normalt af DB-triggeren, men accepteres ved insert */
  updated_at?: string;
};

/* ---------- creator_followers (seere følger skabere) ---------- */

export type CreatorFollowerRow = {
  /** TEXT — creators.id er ikke uuid */
  creator_id: string;
  /** aldrig null: følge kræver en logget-ind konto */
  user_id: string;
  followed_at: string;
};

export type CreatorFollowerInsert = {
  creator_id: string;
  user_id: string;
  followed_at?: string;
};

/** følger er insert/delete-only — de opdateres aldrig */
export type CreatorFollowerUpdate = never;

/* ---------- collections (kuraterede samlinger — redaktionsdata) ---------- */

export type CollectionRow = {
  id: string;
  slug: string;
  /** dansk canonical titel */
  title: string;
  /** oversættelser pr. sprog (en, es, fr, de, no, sv, fi) — null = ingen endnu */
  title_i18n: Record<string, string> | null;
  /** dansk canonical beskrivelse */
  description: string;
  description_i18n: Record<string, string> | null;
  sort_order: number;
  created_at: string;
  /** røres automatisk af trg_collection_touch ved UPDATE */
  updated_at: string;
};

/** dashboard-only: app'en skriver aldrig samlinger (ingen RLS-write-policy) */
export type CollectionInsert = never;

export type CollectionUpdate = never;

/* ---------- collection_films (film-medlemskab i en samling) ---------- */

export type CollectionFilmRow = {
  collection_id: string;
  documentary_slug: string;
  sort_order: number;
  created_at: string;
};

/** dashboard-only: medlemskaber kurateres udelukkende i dashboardet */
export type CollectionFilmInsert = never;

export type CollectionFilmUpdate = never;

/* ---------- film_subtitles (AI-undertekster pr. film+sprog) ---------- */

export type FilmSubtitleRow = {
  id: string;
  documentary_slug: string;
  /** en af platformssprogene (13) — håndhæves af check-constraint */
  locale: string;
  /** public Storage-URL på VTT'en; null mens status ikke er 'ready' */
  vtt_url: string | null;
  /** 'processing' | 'ready' | 'failed' — håndhæves af check-constraint */
  status: string;
  /** 'ai' = pipeline-genereret; 'manual' reserveret til fremtidig upload */
  source: string;
  /** fejlbesked når status = 'failed' */
  error: string | null;
  created_at: string;
  /** røres automatisk af trg_film_subtitle_touch ved UPDATE */
  updated_at: string;
};

export type FilmSubtitleInsert = {
  id?: string;
  documentary_slug: string;
  locale: string;
  vtt_url?: string | null;
  status?: string;
  source?: string;
  error?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type FilmSubtitleUpdate = {
  vtt_url?: string | null;
  status?: string;
  error?: string | null;
  updated_at?: string;
};

/* ---------- film_trailers (trailer pr. film — slug er PK) ---------- */

export type FilmTrailerRow = {
  documentary_slug: string;
  /** hvor i filmen klippet starter */
  start_sec: number;
  /** klippets længde — fast 90 fra API'et, håndhæves af check */
  length_sec: number;
  /** public URL på trailer-MP4'en (Bunny eller legacy Supabase);
   *  null mens ikke 'ready' */
  trailer_url: string | null;
  /** Bunny-videoens GUID (9/11) — null = legacy Supabase-URL */
  bunny_video_id: string | null;
  /** 'processing' | 'ready' | 'failed' — håndhæves af check-constraint */
  status: string;
  /** fejlbesked når status = 'failed' */
  error: string | null;
  created_at: string;
  /** røres automatisk af trg_film_trailer_touch ved UPDATE */
  updated_at: string;
};

export type FilmTrailerInsert = {
  documentary_slug: string;
  start_sec?: number;
  length_sec?: number;
  trailer_url?: string | null;
  bunny_video_id?: string | null;
  status?: string;
  error?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type FilmTrailerUpdate = {
  start_sec?: number;
  length_sec?: number;
  trailer_url?: string | null;
  bunny_video_id?: string | null;
  status?: string;
  error?: string | null;
  updated_at?: string;
};

export type Database = {
  public: {
    Tables: {
      creators: {
        Row: CreatorRow;
        Insert: CreatorInsert;
        Update: CreatorUpdate;
        Relationships: [];
      };
      documentaries: {
        Row: DocumentaryRow;
        Insert: DocumentaryInsert;
        Update: DocumentaryUpdate;
        Relationships: [];
      };
      watch_history: {
        Row: WatchHistoryRow;
        Insert: WatchHistoryInsert;
        Update: WatchHistoryUpdate;
        Relationships: [];
      };
      saved_films: {
        Row: SavedFilmRow;
        Insert: SavedFilmInsert;
        Update: SavedFilmUpdate;
        Relationships: [];
      };
      view_sessions: {
        Row: ViewSessionRow;
        Insert: ViewSessionInsert;
        Update: ViewSessionUpdate;
        Relationships: [];
      };
      view_events: {
        Row: ViewEventRow;
        Insert: ViewEventInsert;
        /** append-only — hændelser opdateres aldrig */
        Update: never;
        Relationships: [];
      };
      comments: {
        Row: CommentRow;
        Insert: CommentInsert;
        Update: CommentUpdate;
        Relationships: [];
      };
      comment_likes: {
        Row: CommentLikeRow;
        Insert: CommentLikeInsert;
        Update: CommentLikeUpdate;
        Relationships: [
          {
            foreignKeyName: "comment_likes_comment_id_fkey";
            columns: ["comment_id"];
            isOneToOne: false;
            referencedRelation: "comments";
            referencedColumns: ["id"];
          },
        ];
      };
      creator_followers: {
        Row: CreatorFollowerRow;
        Insert: CreatorFollowerInsert;
        Update: CreatorFollowerUpdate;
        Relationships: [
          {
            foreignKeyName: "creator_followers_creator_id_fkey";
            columns: ["creator_id"];
            isOneToOne: false;
            referencedRelation: "creators";
            referencedColumns: ["id"];
          },
        ];
      };
      creator_applications: {
        Row: CreatorApplicationRow;
        Insert: CreatorApplicationInsert;
        Update: CreatorApplicationUpdate;
        Relationships: [];
      };
      user_handles: {
        Row: UserHandleRow;
        Insert: UserHandleInsert;
        /** tag'et er uforanderligt — ingen update-sti findes */
        Update: never;
        Relationships: [];
      };
      credit_ledger: {
        Row: CreditLedgerRow;
        Insert: CreditLedgerInsert;
        Update: CreditLedgerUpdate;
        Relationships: [];
      };
      credit_purchases: {
        Row: CreditPurchaseRow;
        Insert: CreditPurchaseInsert;
        Update: CreditPurchaseUpdate;
        Relationships: [];
      };
      user_referral_codes: {
        Row: UserReferralCodeRow;
        Insert: UserReferralCodeInsert;
        Update: UserReferralCodeUpdate;
        Relationships: [];
      };
      creator_payouts: {
        Row: CreatorPayoutRow;
        Insert: CreatorPayoutInsert;
        Update: CreatorPayoutUpdate;
        Relationships: [];
      };
      creator_payout_methods: {
        Row: CreatorPayoutMethodRow;
        Insert: CreatorPayoutMethodInsert;
        Update: CreatorPayoutMethodUpdate;
        Relationships: [];
      };
      creator_payout_requests: {
        Row: CreatorPayoutRequestRow;
        Insert: CreatorPayoutRequestInsert;
        Update: CreatorPayoutRequestUpdate;
        Relationships: [];
      };
      creator_posts: {
        Row: CreatorPostRow;
        Insert: CreatorPostInsert;
        Update: CreatorPostUpdate;
        Relationships: [
          {
            foreignKeyName: "creator_posts_creator_id_fkey";
            columns: ["creator_id"];
            isOneToOne: false;
            referencedRelation: "creators";
            referencedColumns: ["id"];
          },
        ];
      };
      collections: {
        Row: CollectionRow;
        /** dashboard-only — ingen RLS-write-policy */
        Insert: CollectionInsert;
        Update: CollectionUpdate;
        Relationships: [];
      };
      klub_posts: {
        Row: KlubPostRow;
        /** medlems-væg: RLS-politikerne er autoriteten
         *  (select/insert kun for Legender via er_klub_medlem) */
        Insert: KlubPostInsert;
        /** ingen update/delete-policies = moderation er dashboard-arbejde */
        Update: never;
        Relationships: [];
      };
      seer_nyt: {
        Row: SeerNytRow;
        /** seer-indbakken: kun læsning/markering af EGNE rækker;
         *  oprettelse sker KUN via del_til_foelgere /
         *  del_opslag_til_foelgere (security definer) — ingen
         *  insert-policy for klienter */
        Insert: never;
        /** update-vagten (trg_seer_nyt_kun_laest) tillader KUN read_at */
        Update: SeerNytUpdate;
        Relationships: [
          {
            foreignKeyName: "seer_nyt_film_slug_fkey";
            columns: ["film_slug"];
            isOneToOne: false;
            referencedRelation: "documentaries";
            referencedColumns: ["slug"];
          },
          {
            foreignKeyName: "seer_nyt_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "creator_posts";
            referencedColumns: ["id"];
          },
        ];
      };
      notify_waitlist: {
        Row: NotifyWaitlistRow;
        /** fangst-liste: insetbar af hvem-som-helst (RLS insert-policy),
         *  IKKE læsbar via API (e-mail-listen er redaktionens) */
        Insert: NotifyWaitlistInsert;
        Update: never;
        Relationships: [];
      };
      collection_films: {
        Row: CollectionFilmRow;
        /** dashboard-only — ingen RLS-write-policy */
        Insert: CollectionFilmInsert;
        Update: CollectionFilmUpdate;
        Relationships: [
          {
            foreignKeyName: "collection_films_collection_id_fkey";
            columns: ["collection_id"];
            isOneToOne: false;
            referencedRelation: "collections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "collection_films_documentary_slug_fkey";
            columns: ["documentary_slug"];
            isOneToOne: false;
            referencedRelation: "documentaries";
            referencedColumns: ["slug"];
          },
        ];
      };
      film_subtitles: {
        Row: FilmSubtitleRow;
        Insert: FilmSubtitleInsert;
        Update: FilmSubtitleUpdate;
        Relationships: [
          {
            foreignKeyName: "film_subtitles_documentary_slug_fkey";
            columns: ["documentary_slug"];
            isOneToOne: false;
            referencedRelation: "documentaries";
            referencedColumns: ["slug"];
          },
        ];
      };
      film_trailers: {
        Row: FilmTrailerRow;
        Insert: FilmTrailerInsert;
        Update: FilmTrailerUpdate;
        Relationships: [
          {
            foreignKeyName: "film_trailers_documentary_slug_fkey";
            columns: ["documentary_slug"];
            isOneToOne: true;
            referencedRelation: "documentaries";
            referencedColumns: ["slug"];
          },
        ];
      };
    };
    Views: {
      seer_flair: {
        /** Offentlig flair (migration 20261110): KUN user_id + grove
         *  tier-tal — seer_flair-viewet eksponerer ingen sessioner/
         *  enheder/film/dommer, kun milepæl-rådata-mønsteret. */
        Row: {
          user_id: string;
          total_seconds: number;
          tier: number;
        };
        IsReadOnly: true;
        Relationships: [];
      };
    };
    Functions: {
      saldo_sekunder: {
        Args: Record<string, never>;
        Returns: number;
      };
      afregn_session: {
        Args: { p_session_id: string };
        /**
         * jsonb: { watched_seconds } — altid til stede, også ved
         * 'allerede_afregnet'. Læses af validate-ruten til
         * støtte-beviset.
         */
        Returns: { watched_seconds: number };
      };
      indfri_koeb: {
        Args: { p_stripe_session_id: string };
        /** jsonb: { fundet, indfriet? } — kaldes kun af webhook-ruten */
        Returns: unknown;
      };
      creator_indtjening: {
        Args: { p_creator_handle: string };
        /** jsonb: { optjent_usd, udbetalt_usd, tilgaengelig_usd, sete_minutter, film } */
        Returns: unknown;
      };
      har_set_film: {
        Args: { p_slug: string };
        /** true hvis auth.uid() har afregnet seertid på filmen (kvalitetsfilter for kommentarer) */
        Returns: boolean;
      };
      er_klub_medlem: {
        Args: Record<string, never>;
        /** true hvis auth.uid() er i Legende-ti-eren (seer_flair.tier = 3, migration 20261112) */
        Returns: boolean;
      };
      klub_taeler: {
        Args: Record<string, never>;
        /** offentlige tal til den låste dør — ingen navne/indhold */
        Returns: { medlemmer: number; indlaeg: number; seneste_tid: string | null };
      };
      film_faedighedsstats: {
        Args: { p_slug?: string | null };
        /** pr. publiceret film: { documentary_slug, afsluttede, faerdige } — offentligt badge-aggregat */
        Returns: unknown;
      };
      film_retention: {
        Args: { p_slug: string };
        /** jsonb: { afsluttede, naaede: [10 pct-tal] } — KUN creatorens ejer (ejer-tjek i funktionen) */
        Returns: unknown;
      };
      creator_tal: {
        Args: { p_creator_handle: string };
        /** jsonb: { ialt, film, daglig, seere } — KUN creatorens
         *  ejer; studiets "Dine tal"-aggregat (20260927_creator_tal) */
        Returns: unknown;
      };
      top_creators: {
        Args: Record<string, never>;
        /** jsonb: [{ handle, navn, land, minutter, afspilninger }] —
         *  offentligt Top 10-leaderboard, gyldige minutter/30 dage
         *  (20260928_top_creators) */
        Returns: unknown;
      };
      handle_optaget: {
        Args: { p_handle: string; p_user_id?: string | null };
        /** true = tag'et findes i creators, creator_applications eller
         *  er reserveret af en ANDEN konto (p_user_ids egne rækker er
         *  tilladt) — kaldes kun af signup-ruten (service role);
         *  triggerne bruger samme prædikat (20261002_user_handles) */
        Returns: boolean;
      };
      del_til_foelgere: {
        Args: { p_slug: string };
        /** jsonb: { foelgere, delt } — skaberens "Del til følgere"-knap;
         *  delt/foelgere-tallet læses af StudioShareFollowersButton
         *  (20261203_seer_indbakke) */
        Returns: unknown;
      };
      del_opslag_til_foelgere: {
        Args: { p_post_id: string };
        /** jsonb: { foelgere, delt } — tick boksen på opslagstavlen
         *  ("inbox share", 20261204_seer_nyt_opslag) */
        Returns: unknown;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};