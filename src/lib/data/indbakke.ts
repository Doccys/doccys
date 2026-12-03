import { createClient } from "@/lib/supabase/server";

/**
 * SEER-INDBAKKEN — "Nyt fra dem du følger" (brugerens beslutninger
 * 3/12). KUN fil-publiceringer, som skaberen selv deler via knappen
 * "Del til følgere" i studiet (del_til_foelgere-RPC'et). Indbakken er
 * meddelelser alene: ingen svar-mulighed, ingen tråde, ingen
 * synlighed mellem seere — hver række er ejer-privat (RLS user_id).
 *
 * Tillid: RLS-politikerne på seer_nyt er autoriteten; koden kalder
 * kun med brugerens egen session. Delingssiden håndhæves af RPC'en
 * (ejerskab + published + følger-fanout i SQL).
 *
 * GRACEFUL: PGRST205/fejl på seer_nyt (pre-migration) → [ ]/0 —
 * menupunktet, siden og badge-tælleren renderes pænt tomt, intet
 * knækker (klub/user_handles-mønsteret).
 */

/** Én besked til seeren, klar til listen (joinet op på skaber + film). */
export interface NytBesked {
  id: string;
  creatorName: string;
  creatorHandle: string | null;
  filmTitle: string;
  filmSlug: string;
  /** servertid for delingen (ms) */
  createdAt: number;
  /** true = seeren har åbnet den (read_at sat) */
  laest: boolean;
}

/** Seerens indbakke, nyeste først (RLS: egne rækker). Skaber-navne
 *  og film-titler joines i to ekstra runder (getFollowedCreators-
 *  mønsteret — ingen embedded-select-afhængighed af FK-navne). */
export async function getSeerNyt(userId: string): Promise<NytBesked[]> {
  try {
    const supabase = await createClient();
    const { data: rows, error } = await supabase
      .from("seer_nyt")
      .select("id, creator_id, film_slug, created_at, read_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    if (!rows || rows.length === 0) return [];

    // skaber-navne + film-titler i to parallel-runder
    const creatorIds = [...new Set(rows.map((row) => row.creator_id))];
    const slugs = [...new Set(rows.map((row) => row.film_slug))];
    const [creatorsRes, filmsRes] = await Promise.all([
      supabase.from("creators").select("id, name, handle").in("id", creatorIds),
      supabase.from("documentaries").select("slug, title").in("slug", slugs),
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

    return rows.map((row) => ({
      id: row.id,
      creatorName: creatorById.get(row.creator_id)?.name ?? "",
      creatorHandle: creatorById.get(row.creator_id)?.handle ?? null,
      filmTitle: filmBySlug.get(row.film_slug) ?? row.film_slug,
      filmSlug: row.film_slug,
      createdAt: Date.parse(row.created_at),
      laest: row.read_at !== null,
    }));
  } catch (err) {
    console.warn("getSeerNyt:", err);
    return [];
  }
}

/** NB: badge-tælleren i rullemenuen læses af MENUEN selv (browser-
 *  klient, samme sted den ellers henter handel/creator) — ingen
 *  server-funktion for den. Siderne bruger kun getSeerNyt. */
