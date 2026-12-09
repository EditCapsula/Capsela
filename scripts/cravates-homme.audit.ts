import { describe, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { rowToCatalogItem, type VestiaireRow } from "../src/lib/vestiaire";
import { computeDefaultCapsule, representativeWeatherFor, CAPSULE_SEASONS } from "../src/lib/capsule";
import { generateOutfitWithFallback, type LeviersMesure } from "../src/lib/logic";
import type { CatalogItem } from "../src/lib/catalog";
import type { OccasionKey } from "../src/lib/types";
import { STYLES_HOMME, assertCatalogueStyles, profilAudit } from "./harnaisAudit";
import { STYLE_ID_TO_CATALOG_LABEL } from "../src/lib/profile";
import type { StyleId } from "../src/lib/profile";

/** La colonne `styles` telle que le SQL proposé l'écrira, construite depuis les identifiants (garde-fou harnaisAudit). */
const libelles = (ids: StyleId[]) => ids.map((id) => STYLE_ID_TO_CATALOG_LABEL[id]).join(", ");

/*
 * AUDIT — LES CRAVATES HOMME (09/12/2026, signalé par la propriétaire : « il manque des cravates pour les tenues habillées de l'homme
 * comme accessoires »). LECTURE SEULE. Le catalogue n'a aucune cravate : trois cravates CANDIDATES (un nœud papillon Glamour, mesuré d'abord, n'entrait dans aucune capsule : Glamour n'est pas un style homme) sont ajoutées EN MÉMOIRE (ids
 * fictifs 109001…), avec les colonnes que le SQL proposé leur donnera. Mesuré dans la même exécution, style par style et saison par
 * saison : les cravates entrent-elles dans la capsule, quelles pièces sortent de la capsule à leur place (règle : ne modifier aucune
 * capsule d'un autre style), et quelle part des tenues habillées à chemise reçoit une cravate (R-S36, levier `sansCravate`).
 */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SB_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const N = 40;

export const CRAVATES_CANDIDATES: Partial<VestiaireRow>[] = [
  { name: "Cravate en soie marine", sous_type: "Cravate", couleur_dominante: "Marine", hex: "#1F2A44", matiere: "Soie", styles: libelles(["classique_chic", "minimaliste"]), occasions: "travail_formel,evenement_perso,soiree,date" },
  { name: "Cravate rayée bordeaux et marine", sous_type: "Cravate", couleur_dominante: "Bordeaux", hex: "#6B1F2A", couleur_secondaire: "Marine", matiere: "Soie", styles: libelles(["preppy"]), occasions: "travail_formel,evenement_perso,soiree,date" },
  { name: "Cravate en maille noire", sous_type: "Cravate", couleur_dominante: "Noir", hex: "#2A2724", matiere: "Soie", styles: libelles(["minimaliste", "casual_chic"]), occasions: "travail_formel,evenement_perso,soiree,date" },
] as Partial<VestiaireRow>[];

function mulberry32(a: number): () => number {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function graine(cle: string): number {
  let h = 2166136261;
  for (let i = 0; i < cle.length; i++) { h ^= cle.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

describe("cravates homme", () => {
  it("mesure", async () => {
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) throw new Error("SUPABASE_URL et SB_SECRET_KEY sont requis.");
    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
    const { data: rows, error } = await supabase.from("vestiaire_universel").select("*").order("id", { ascending: true }).returns<VestiaireRow[]>();
    if (error) throw new Error(error.message);
    const actifs = rows.filter((r) => (r as VestiaireRow & { frozen?: boolean }).frozen !== true);
    const pool = actifs.map(rowToCatalogItem).filter((it): it is CatalogItem => Boolean(it));
    const modele = rows.find((r) => r.id === 1273)!;
    const cravates = CRAVATES_CANDIDATES.map((c, k) =>
      rowToCatalogItem({ ...modele, id: 9001 + k, genre: "homme", category: "accessoires", saison_capsule: "Printemps, Été, Automne, Hiver", niveau_formalite: "habille", role_piece: "base", statement: false, est_basique_capsule: false, couleur_secondaire: null, meteo_min_temp: null, meteo_max_temp: null, ...c } as VestiaireRow)
    ).filter((it): it is CatalogItem => Boolean(it));
    console.log(`cravates candidates : ${cravates.map((c) => `#${c.id} ${c.name} [type ${c.accessoireType}]`).join(" · ")}`);
    const avecCravates = [...pool, ...cravates];
    const ID_CRAVATES = new Set(cravates.map((c) => c.id));
    assertCatalogueStyles(pool, STYLES_HOMME);
    const OCCS: OccasionKey[] = ["travail_formel", "evenement_perso", "soiree", "date", "quotidien"];
    for (const style of STYLES_HOMME) {
      const profil = profilAudit({ gender: "homme", styles: [style] });
      for (const saison of CAPSULE_SEASONS) {
        const meteo = representativeWeatherFor(saison);
        const avant = computeDefaultCapsule(profil, meteo, [], saison, pool);
        const apres = computeDefaultCapsule(profil, meteo, [], saison, avecCravates);
        const sorties = avant.filter((p) => !apres.some((q) => q.id === p.id));
        const entrees = apres.filter((p) => !avant.some((q) => q.id === p.id));
        const parOcc = OCCS.map((occ) => {
          let chemise = 0, cravate = 0, sansRegle = 0;
          for (let k = 0; k < N; k++) {
            for (const [lev, compte] of [[{}, true], [{ sansCravate: true }, false]] as [LeviersMesure, boolean][]) {
              const vrai = Math.random;
              Math.random = mulberry32(graine(`${style}|${saison}|${occ}|${k}`));
              let ids: number[] = [];
              try { ids = generateOutfitWithFallback(apres, meteo, occ, "Présentiel", "Verre", [], "homme", saison, lev).ids; } finally { Math.random = vrai; }
              const aCravate = ids.some((id) => ID_CRAVATES.has(id));
              if (compte) { if (ids.some((id) => { const p = apres.find((q) => q.id === id); return p?.cat === "haut" && /chemise/i.test(`${p.subtype ?? ""} ${p.name}`); })) chemise++; if (aCravate) cravate++; }
              else if (aCravate) sansRegle++;
            }
          }
          return `${occ} ${cravate}/${chemise}${sansRegle ? ` (sans règle ${sansRegle})` : ""}`;
        });
        console.log(`${style} · ${saison} · entrées ${entrees.map((p) => p.name).join(", ") || "aucune"} · sorties ${sorties.map((p) => `${p.name} (#${p.id})`).join(", ") || "aucune"} · cravate / tenues à chemise sur ${N} : ${parOcc.join(" · ")}`);
      }
    }
  }, 900000);
});
