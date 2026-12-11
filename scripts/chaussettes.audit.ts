import { describe, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { rowToCatalogItem, type VestiaireRow } from "../src/lib/vestiaire";
import { STRATEGIE_PRODUCTION, computeDefaultCapsule, representativeWeatherFor, type CapsuleSeason } from "../src/lib/capsule";
import { CATS } from "../src/lib/data";
import { estChaussettes } from "../src/lib/attributes";
import { poolDePlanification } from "../src/lib/selectors";
import { generateOutfitWithFallback, isCompleteOutfit } from "../src/lib/logic";
import type { CatalogItem } from "../src/lib/catalog";
import type { CategoryKey, Item, OccasionKey } from "../src/lib/types";
import { STYLES_FEMME, STYLES_HOMME, profilAudit, lireVestiaireComplet } from "./harnaisAudit";

/*
 * AUDIT — LES CHAUSSETTES DE STYLE (11/12/2026, R-S41, SelectionStrategy.chaussettes). LECTURE SEULE. Les 13 chaussettes (1457–1469)
 * lues même gelées. Avant / après dans la même exécution, même catalogue, même météo (hiver) : AVANT = capsule sans chaussettes et
 * moteur sans association ; APRÈS = production. Dressing vide. Pour chaque style et occasion, 30 tirages : tenues complètes,
 * tenues avec chaussettes, et les paires posées (avec leur chaussure) — pour vérifier qu'elles ne sortent que dans les associations.
 */
const URL_SB = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const CLE = process.env.SB_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const CAT_KEYS = CATS.map(([k]) => k) as CategoryKey[];
const OCCASIONS: OccasionKey[] = ["quotidien", "date", "soiree", "travail_formel"];

describe("chaussettes de style", () => {
  it("mesure", async () => {
    if (!URL_SB || !CLE) throw new Error("SUPABASE_URL et SB_SECRET_KEY sont requis.");
    const data = await lireVestiaireComplet<VestiaireRow>(createClient(URL_SB, CLE));
    const catalogue = data
      .filter((r) => (r as VestiaireRow & { frozen?: boolean }).frozen !== true || (r.id >= 1457 && r.id <= 1469))
      .map(rowToCatalogItem)
      .filter((x): x is CatalogItem => Boolean(x));
    const SAISON = (process.env.SAISON_AUDIT ?? "Hiver") as CapsuleSeason;
    const meteo = representativeWeatherFor(SAISON);
    console.log(`Saison : ${SAISON}`);
    // Bras de mesure (règle d'audit, point 3) : sans chaussettes ; associations 1 à 5 (mesure du 11/12/2026) ; chacune des
    // associations 6 à 8 seule en plus ; les huit (production). Même catalogue, même saison, seul le levier varie.
    const BRAS = [
      ["sans", { ...STRATEGIE_PRODUCTION, chaussettes: undefined }, { sansChaussettes: true }],
      ["1-5", STRATEGIE_PRODUCTION, { chaussettesSansAssociations: [6, 7, 8] }],
      ["+6", STRATEGIE_PRODUCTION, { chaussettesSansAssociations: [7, 8] }],
      ["+7", STRATEGIE_PRODUCTION, { chaussettesSansAssociations: [6, 8] }],
      ["+8", STRATEGIE_PRODUCTION, { chaussettesSansAssociations: [6, 7] }],
      ["1-8", STRATEGIE_PRODUCTION, undefined],
    ] as const;
    const total: Record<string, { looks: number; completes: number; chaussettes: number }> = Object.fromEntries(BRAS.map(([b]) => [b, { looks: 0, completes: 0, chaussettes: 0 }]));
    for (const [genre, styles] of [["femme", STYLES_FEMME], ["homme", STYLES_HOMME]] as const) {
      console.log(`\n══════ ${genre.toUpperCase()}`);
      for (const style of styles) {
        const profil = profilAudit({ gender: genre, styles: [style] });
        const cellules: string[] = [];
        const paires = new Map<string, number>();
        for (const [bras, strategie, leviers] of BRAS) {
          const capsule = computeDefaultCapsule(profil, meteo, [], SAISON, catalogue, strategie);
          const nbCapsule = capsule.filter(estChaussettes).length;
          const parOcc: string[] = [];
          for (const occ of OCCASIONS) {
            const pool = poolDePlanification({ items: [], capsule, occasion: occ, dressingSeul: false, meteo, categories: CAT_KEYS, genre, workMode: "Présentiel" });
            let completes = 0;
            let avec = 0;
            for (let i = 0; i < 30; i++) {
              const r = generateOutfitWithFallback(pool, meteo, occ, "Présentiel", "Restaurant / date romantique", [], genre, null, leviers);
              const ps = r.ids.map((id) => pool.find((x) => x.id === id)).filter((x): x is Item => Boolean(x));
              if (!r.noCompleteOutfit && isCompleteOutfit(ps)) completes++;
              const ch = ps.find(estChaussettes);
              if (ch) {
                avec++;
                const cle = `${ch.name} + ${ps.find((x) => x.cat === "chaussures")?.shoeType ?? "?"} (${occ})`;
                if (bras === "1-8") paires.set(cle, (paires.get(cle) ?? 0) + 1);
              }
              total[bras].looks++;
            }
            total[bras].completes += completes;
            total[bras].chaussettes += avec;
            parOcc.push(`${occ} ${completes}/${avec}`);
          }
          cellules.push(`${bras.toUpperCase()} [capsule ${nbCapsule}] ${parOcc.join(" ")}`);
        }
        console.log(`${style}\n   ${cellules.join("\n   ")}${paires.size ? "\n   paires : " + [...paires].map(([k, n]) => `${k} ×${n}`).join(" · ") : ""}`);
      }
    }
    console.log("\n══════ TOTAL (complètes / avec chaussettes)");
    for (const [b] of BRAS) console.log(b, `${total[b].completes}/${total[b].looks} complètes · ${total[b].chaussettes} avec chaussettes`);
  }, 3600000);
});
