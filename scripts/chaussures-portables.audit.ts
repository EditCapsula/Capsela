import { describe, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { rowToCatalogItem, type VestiaireRow } from "../src/lib/vestiaire";
import { rowToItem, type DressingItemRow } from "../src/lib/dressing";
import { computeDefaultCapsule, representativeWeatherFor } from "../src/lib/capsule";
import { CATS } from "../src/lib/data";
import { poolDePlanification } from "../src/lib/selectors";
import { generateOutfitWithFallback, isCompleteOutfit } from "../src/lib/logic";
import { OCCASIONS_FETES } from "../src/lib/editionFetes";
import { composerFeteDuProfil, poolDeFeteDuProfil } from "../src/lib/feteDuProfil";
import type { CatalogItem } from "../src/lib/catalog";
import type { CategoryKey, Item, OccasionKey } from "../src/lib/types";
import { STYLES_FEMME, STYLES_HOMME, profilAudit } from "./harnaisAudit";

/*
 * AUDIT — DES CHAUSSURES PORTABLES (11/12/2026, selectors.ts `chaussuresPortables`, logic.ts `sandalesNoiresEnInterieurFestif`).
 * LECTURE SEULE. Avant / après dans la même exécution, même catalogue, même météo d'hiver ; seul le pool des chaussures varie.
 *   1. Un dressing de SYNTHÈSE qui reproduit le cas signalé (cuissardes, sandales à talons d'été, robe courte d'été, perfecto) : tenue du
 *      jour, 20 tirages par occasion — tenues complètes, et la paire retenue.
 *   2. Le même dressing avec des sandales à talons NOIRES : l'édition fêtes les propose-t-elle en soirée, jamais au brunch ni au quotidien ?
 *   3. Les seize styles au dressing vide : rien ne doit bouger (un dressing sans chaussures prend déjà celles de la capsule).
 */
const URL_SB = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const CLE = process.env.SB_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const CAT_KEYS = CATS.map(([k]) => k) as CategoryKey[];
const OCCASIONS: OccasionKey[] = ["quotidien", "travail_formel", "date", "soiree", "voyage", "sport", "cocooning"];

const ligne = (r: Partial<DressingItemRow> & Pick<DressingItemRow, "id" | "cat" | "name" | "color" | "hex" | "season">): Item =>
  rowToItem({ user_id: "audit", brand: null, size: null, occasion: null, shoe_type: null, matiere: null, coupe: null, sac_type: null, bijou_type: null, accessoire_type: null, subtype: null, photo_url: null, worn: null, worn_prev: null, created_at: "2026-12-01", ...r } as DressingItemRow);

const DRESSING_SIGNALE: Item[] = [
  ligne({ id: 1, cat: "chaussures", name: "Cuissarde", color: "Noir", hex: "#2A2724", season: "Toutes saisons", saisons: ["Printemps", "Automne", "Hiver"], shoe_type: "Bottes" }),
  ligne({ id: 2, cat: "chaussures", name: "Sandales rouges à talons", color: "Rouge cerise", hex: "#A32B33", season: "Printemps / Été", saisons: ["Printemps", "Été"], shoe_type: "Sandales à talons" }),
  ligne({ id: 3, cat: "robe", name: "Robe courte fleurie", color: "Blanc", hex: "#F7F4EE", season: "Printemps / Été", saisons: ["Printemps", "Été"], subtype: "Courte", manches: "sans", motif: "fleurs" }),
  ligne({ id: 4, cat: "veste", name: "Veste perfecto noire", color: "Noir", hex: "#2A2724", season: "Automne / Hiver", saisons: ["Automne", "Hiver"], subtype: "Perfecto", matiere: "Cuir", manches: "longues" }),
];
const SANDALES_NOIRES = ligne({ id: 5, cat: "chaussures", name: "Sandales noires à talons", color: "Noir", hex: "#2A2724", season: "Printemps / Été", saisons: ["Printemps", "Été"], shoe_type: "Sandales à talons" });

describe("chaussures portables", () => {
  it("mesure", async () => {
    if (!URL_SB || !CLE) throw new Error("SUPABASE_URL et SB_SECRET_KEY sont requis.");
    const { data, error } = await createClient(URL_SB, CLE).from("vestiaire_universel").select("*").returns<VestiaireRow[]>();
    if (error) throw new Error(error.message);
    const catalogue = data.filter((r) => (r as VestiaireRow & { frozen?: boolean }).frozen !== true).map(rowToCatalogItem).filter((x): x is CatalogItem => Boolean(x));
    const meteo = representativeWeatherFor("Hiver");
    const profile = { ...profilAudit({ gender: "femme", styles: ["casual_chic", "minimaliste", "glamour"] }), morphology: "f_triangle_inverse" } as ReturnType<typeof profilAudit>;

    console.log("\n══════ 1. TENUE DU JOUR, dressing signalé (complètes sur 20 · paires retenues)");
    const capsule = computeDefaultCapsule(profile, meteo, [], "Hiver", catalogue);
    for (const occ of OCCASIONS) {
      const cellules = ([["AVANT", true], ["APRÈS", false]] as const).map(([nom, sans]) => {
        const pool = poolDePlanification({ items: DRESSING_SIGNALE, capsule, occasion: occ, dressingSeul: false, meteo, categories: CAT_KEYS, genre: "femme", workMode: "Présentiel", sansChaussuresPortables: sans });
        let completes = 0;
        const paires = new Map<string, number>();
        for (let i = 0; i < 20; i++) {
          const r = generateOutfitWithFallback(pool, meteo, occ, "Présentiel", "Restaurant / date romantique", [], "femme");
          const ps = r.ids.map((id) => pool.find((x) => x.id === id)).filter((x): x is Item => Boolean(x));
          if (!r.noCompleteOutfit && isCompleteOutfit(ps)) completes++;
          const ch = ps.find((p) => p.cat === "chaussures");
          paires.set(ch?.name ?? "aucune", (paires.get(ch?.name ?? "aucune") ?? 0) + 1);
        }
        return `${nom} ${completes}/20 ${JSON.stringify(Object.fromEntries(paires))}`;
      });
      console.log(occ.padEnd(15), cellules.join("  |  "));
    }

    console.log("\n══════ 2. ÉDITION FÊTES, dressing signalé + sandales noires à talons (looks · looks avec les sandales noires)");
    const avecNoires = [...DRESSING_SIGNALE, SANDALES_NOIRES];
    const capsule2 = computeDefaultCapsule(profile, meteo, [], "Hiver", catalogue);
    for (const o of OCCASIONS_FETES) {
      const c = { items: avecNoires, capsule: capsule2, catalogue, profile, meteo };
      const pool = poolDeFeteDuProfil(c, o, null);
      const tenues = composerFeteDuProfil(c, pool, o, { occasion: o.cle, ambiance: null, pull: null });
      console.log(o.cle.padEnd(15), `${tenues.length} looks · ${tenues.filter((t) => t.ids.includes(5)).length} avec les sandales noires`);
    }
    const poolJour = poolDePlanification({ items: avecNoires, capsule: capsule2, occasion: "soiree", dressingSeul: false, meteo, categories: CAT_KEYS, genre: "femme", workMode: "Présentiel" });
    let noiresJour = 0;
    for (let i = 0; i < 20; i++) if (generateOutfitWithFallback(poolJour, meteo, "soiree", "Présentiel", "Verre", [], "femme").ids.includes(5)) noiresJour++;
    console.log("tenue du jour, soirée".padEnd(15), `${noiresJour}/20 avec les sandales noires (en soirée, des sandales à talons sont permises l'hiver : R-B22 bis)`);

    console.log("\n══════ 3. DRESSING VIDE, seize styles : tenues complètes sur 10, avant → après (quotidien, soirée)");
    for (const [genre, styles] of [["femme", STYLES_FEMME], ["homme", STYLES_HOMME]] as const) {
      const cellules: string[] = [];
      for (const style of styles) {
        const p = profilAudit({ gender: genre, styles: [style] });
        const cap = computeDefaultCapsule(p, meteo, [], "Hiver", catalogue);
        const mesures = (["quotidien", "soiree"] as OccasionKey[]).map((occ) =>
          ([true, false] as const).map((sans) => {
            const pool = poolDePlanification({ items: [], capsule: cap, occasion: occ, dressingSeul: false, meteo, categories: CAT_KEYS, genre, workMode: "Présentiel", sansChaussuresPortables: sans });
            return pool.map((x) => x.id).sort((a, b) => a - b).join(",");
          })
        );
        cellules.push(`${style} ${mesures.every(([a, b]) => a === b) ? "identique" : "DIFFÉRENT"}`);
      }
      console.log(genre, cellules.join(" · "));
    }
  }, 3600000);
});
