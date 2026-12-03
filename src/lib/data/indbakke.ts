import { createClient } from "@/lib/supabase/server";

/**
 * SEER-INDBAKKEN — "Nyt fra dem du følger" (brugerens beslutninger
 * 3/12, udvidet samme dag: også TAVLE-OPSLAG). To besked-typer, begge
 * skaberens egen handling: del_til_foelgere (film-knappen i studiet)
 * og del_opslag_til_foelgere (tick boksen "Del til følgere" på
 * opslagstavlen). Indbakken er meddelelser alene: ingen svar-mulighed,
 * ingen tråde, ingen synlighed mellem seere — hver række er
 * ejer-privat (RLS user_id).
 *
 * Tillid: RLS-politikerne på seer_nyt er autoriteten; koden kalder
 * kun med brugerens egen session. Delingssiden håndhæves af RPC'erne
 * (ejerskab + fanout i SQL; film-delingen kræver published).
 *
 * GRACEFUL: PGRST205/fejl på seer_nyt (pre-migration) → [ ] —
 * menupunktet, siden og badge-tælleren renderes pænt tomt, intet
 * knækker (klub/user_handles-mønsteret).
 */

/** Én besked til seeren: enten en film eller et tavle-opslag. */
export interface NytBesked {
  id: string;
  type: "film" | "opslag";
  creatorName: string;
  creatorHandle: string | null;
  /** film-deling */
  filmTitle: string | null;
  filmSlug: string | null;
  /** opslag-deling: opslagets brødtekst (snippet i listen) */
  opslagTekst: string | null;
  /** servertid for delingen (ms) */
  createdAt: number;
  /** true = seeren har åbnet den (read_at sat) */
  laest: boolean;
}

/** Seerens indbakke, nyeste først (RLS: egne rækker). Skaber-navne /
 *  film-titler / opslagstekster joines i parallel-runder
 *  (getFollowedCreators-mønsteret — ingen FK-embed-afhængighed). */
export async function getSeerNyt(userId: string): Promise<NytBesked[]> {
  try {
    const supabase = await createClient();
    const { data: rows, error } = await supabase
      .from("seer_nyt")
      .select("id, creator_id, film_slug, post_id, created_at, read_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    if (!rows || rows.length === 0) return [];

    // joins: skabere + film-titler + opslagstekster i parallel
    const creatorIds = [...new Set(rows.map((row) => row.creator_id))];
    const slugs = [
      ...new Set(
        rows.map((row) => row.film_slug).filter((slug): slug is string => slug !== null),
      ),
    ];
    const postIds = [
      ...new Set(
        rows.map((row) => row.post_id).filter((pid): pid is string => pid !== null),
      ),
    ];
    const [creatorsRes, filmsRes, postsRes] = await Promise.all([
      supabase.from("creators").select("id, name, handle").in("id", creatorIds),
      slugs.length
        ? supabase.from("documentaries").select("slug, title").in("slug", slugs)
        : Promise.resolve({ data: [], error: null }),
      postIds.length
        ? supabase.from("creator_posts").select("id, body").in("id", postIds)
        : Promise.resolve({ data: [], error: null }),
    ]);
    const creatorById = new Map(
      (creatorsRes.data ?? []).map((row) => [
        row.id,
        { name: row.name as string, handle: row.handle as string | null },
      ]),
    );
    const filmBySlug = new Map(
      (filmsRes.data ?? []).map((row) => [row.slug, row.title as string]),
    );
    const postById = new Map(
      (postsRes.data ?? []).map((row) => [row.id, row.body as string]),
    );

    return rows.map((row) => {
      const creator = creatorById.get(row.creator_id);
      return {
        id: row.id,
        type: row.film_slug !== null ? ("film" as const) : ("opslag" as const),
        creatorName: creator?.name ?? "",
        creatorHandle: creator?.handle ?? null,
        filmTitle: row.film_slug !== null ? (filmBySlug.get(row.film_slug) ?? row.film_slug) : null,
        filmSlug: row.film_slug,
        opslagTekst: row.post_id !== null ? (postById.get(row.post_id) ?? "…") : null,
        createdAt: Date.parse(row.created_at),
        laest: row.read_at !== null,
      };
    });
  } catch (err) {
    console.warn("getSeerNyt:", err);
    return [];
  }
}

/** NB: badge-tælleren i rullemenuen læses af MENUEN selv (browser-
 *  klient, samme sted den ellers henter handel/creator) — ingen
 *  server-funktion for den. Siderne bruger kun getSeerNyt. */
