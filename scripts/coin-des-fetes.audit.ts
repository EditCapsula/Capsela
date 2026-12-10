import { describe, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { rowToCatalogItem, type VestiaireRow } from "../src/lib/vestiaire";
import { computeDefaultCapsule, representativeWeatherFor } from "../src/lib/capsule";
import { CATS } from "../src/lib/data";
import { poolDePlanification } from "../src/lib/selectors";
import { MOMENTS_FETES, composerTenuesDeFete, estPieceDeFete, piecesDeFeteDuStyle, poolDesFetes } from "../src/lib/coinDesFetes";
import type { CatalogItem } from "../src/lib/catalog";
import type { CategoryKey, Item } from "../src/lib/types";
import { STYLES_FEMME, STYLES_HOMME, assertCatalogueStyles, profilAudit } from "./harnaisAudit";

/*
 * AUDIT — LE COIN DES FÊTES (10/12/2026, coinDesFetes.ts). LECTURE SEULE. Sur le catalogue réel et une utilisatrice au dressing vide
 * (capsule d'hiver seule), style par style et genre par genre : combien de pièces de fête du style le catalogue offre, combien de
 * tenues chaque moment obtient (sur 3), et combien en portent une pièce de fête (« n/f »), avec et sans l'envie du moment. Le dressing réel d'une utilisatrice change ces
 * chiffres : ils disent ce que le catalogue permet, pas ce que verra chacune.
 */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SB_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const CAT_KEYS = CATS.map(([k]) => k) as CategoryKey[];

describe("coin des fêtes", () => {
  it("mesure", async () => {
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) throw new Error("SUPABASE_URL et SB_SECRET_KEY sont requis.");
    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
    const { data: rows, error } = await supabase.from("vestiaire_universel").select("*").order("id", { ascending: true }).returns<VestiaireRow[]>();
    if (error) throw new Error(error.message);
    const catalogue = rows.filter((r) => (r as VestiaireRow & { frozen?: boolean }).frozen !== true).map(rowToCatalogItem).filter((it): it is CatalogItem => Boolean(it));
    assertCatalogueStyles(catalogue, STYLES_FEMME);
    const meteo = representativeWeatherFor("Hiver");
    for (const [genre, styles] of [["femme", STYLES_FEMME], ["homme", STYLES_HOMME]] as const) {
      console.log(`\n══════ ${genre.toUpperCase()}`);
      for (const style of styles) {
        const profil = profilAudit({ gender: genre, styles: [style] });
        const capsule = computeDefaultCapsule(profil, meteo, [], "Hiver", catalogue);
        const base = poolDePlanification({ items: [], capsule, occasion: "soiree", dressingSeul: false, meteo, categories: CAT_KEYS, genre, workMode: "Présentiel" });
        const fete = piecesDeFeteDuStyle(catalogue, genre, [style]);
        const pool: Item[] = poolDesFetes(base, fete);
        // Deux bras, même pool : avec l'envie du moment passée au moteur (humeurs), et sans.
        const parMoment = MOMENTS_FETES.flatMap((m) =>
          [true, false].map((avecEnvie) => {
            const t = composerTenuesDeFete({ pool, meteo, moment: m, preferredHexes: [], gender: genre, morphology: null, avecEnvie });
            const avecFete = t.filter((x) => x.ids.some((id) => estPieceDeFete(pool.find((q) => q.id === id)!))).length;
            return `${m.cle}${avecEnvie ? "+envie" : ""} ${t.length}/${avecFete}`;
          })
        );
        console.log(`${style} · ${fete.length} pièce(s) de fête du style (${fete.map((f) => f.name).slice(0, 4).join(", ")}${fete.length > 4 ? "…" : ""}) · ${parMoment.join(" · ")}`);
      }
    }
  }, 600000);
});
