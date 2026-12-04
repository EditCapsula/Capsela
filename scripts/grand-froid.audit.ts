import { describe, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { rowToCatalogItem, type VestiaireRow } from "../src/lib/vestiaire";
import { CHALEUR_HORS_SAISON, computeDefaultCapsule, weatherForDay } from "../src/lib/capsule";
import { estChaussureDeGrandFroid, generateOutfitWithFallback } from "../src/lib/logic";
import type { CatalogItem } from "../src/lib/catalog";
import type { OccasionKey, WorkMode } from "../src/lib/types";
import { assertCatalogueStyles, profilAudit } from "./harnaisAudit";

/*
 * AUDIT DES RÈGLES DE GRAND FROID (04/12/2026) — LECTURE SEULE.
 *
 * Pourquoi : la première recette (homme, Minimaliste + Casual chic, hiver) a sorti, à 5° et moins, des tenues de travail et de
 * rendez-vous SANS chaussures et avec un sweat borné à 5°, alors que la capsule a des bottines Chelsea et des pulls. Hypothèse : R-S35
 * (dure) fait échouer le premier palier de formalité, et le moteur retombe sur un palier abaissé.
 *
 * CONFIGURATION GELÉE (règle d'audit) : le vrai catalogue ; le profil de la recette ; capsule Hiver recalculée à chaque température ;
 * levier étudié : `sansReglesDeGrandFroid` (R-S35 et R-S36), tout le reste fixe ; 30 tirages par case ; les deux bras dans la même
 * exécution, sur la même capsule.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SB_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const CAS: { occasion: OccasionKey; workMode: WorkMode; libelle: string }[] = [
  { occasion: "quotidien", workMode: "Présentiel", libelle: "Quotidien" },
  { occasion: "travail_formel", workMode: "Présentiel", libelle: "Travail" },
  { occasion: "travail_formel", workMode: "Entretien", libelle: "Entretien" },
  { occasion: "date", workMode: "Présentiel", libelle: "Rendez-vous" },
  { occasion: "soiree", workMode: "Présentiel", libelle: "Soirée" },
  { occasion: "voyage", workMode: "Présentiel", libelle: "Voyage" },
  { occasion: "evenement_perso", workMode: "Présentiel", libelle: "Cérémonie" },
];
const TIRAGES = 30;

describe("grand froid — avant / après sur le catalogue réel", () => {
  it("mesure les paires, les paliers et les hauts", async () => {
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) throw new Error("SUPABASE_URL et SB_SECRET_KEY sont requis.");
    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
    const { data: rows, error } = await supabase.from("vestiaire_universel").select("*").order("id", { ascending: true }).returns<VestiaireRow[]>();
    if (error) throw new Error(`Lecture impossible : ${error.message}`);
    const pool = rows.filter((r) => (r as VestiaireRow & { frozen?: boolean }).frozen !== true).map(rowToCatalogItem).filter((it): it is CatalogItem => Boolean(it));
    const profil = profilAudit({ gender: "homme", styles: ["minimaliste", "casual_chic"] });
    assertCatalogueStyles(pool, ["minimaliste", "casual_chic"]);
    for (const temp of [-2, 5, 8]) {
      const meteo = weatherForDay(temp, "Nuageux", "Hiver", CHALEUR_HORS_SAISON);
      const capsule = computeDefaultCapsule(profil, meteo, [], "Hiver", pool);
      const chaudes = capsule.filter(estChaussureDeGrandFroid);
      console.log(`\n══ ${temp}° — paires chaudes de la capsule : ${chaudes.map((c) => `${c.name} (occasions : ${(c.occasion ?? []).join(", ") || "aucune"})`).join(" ; ") || "aucune"}`);
      // Le détail des pièces qui décident (ajouté le 04/12/2026) : occasions et saisons déclarées, bornes, formalité.
      if (temp === -2) {
        for (const p of capsule.filter((x) => ["chaussures", "haut", "pull", "veste"].includes(x.cat)))
          console.log(`    · ${p.cat.padEnd(10)} ${p.name} — occasions : ${(p.occasion ?? []).join(", ") || "aucune"} ; saison : ${p.season} ; bornes ${p.meteoMinTemp ?? "–"}/${p.meteoMaxTemp ?? "–"} ; formalité ${p.niveauFormalite ?? "?"} ; rôle ${p.rolePiece ?? "?"}`);
        const r = generateOutfitWithFallback(capsule, meteo, "travail_formel", "Présentiel", "Verre", [], "homme", "Hiver");
        console.log(`    Travail à -2° : ${r.ids.map((id) => capsule.find((i) => i.id === id)?.name).join(" + ")} | manques : ${r.missingCats.join(", ") || "aucun"} | palier demandé ${r.requestedFormality}, obtenu ${r.resolvedFormality} | occasion relâchée : ${r.occasionRelachee}`);
      }
      console.log(`  cas          | bras  | sans paire | paire chaude | palier abaissé | haut principal le plus fréquent`);
      for (const c of CAS) {
        for (const avant of [true, false]) {
          let sansPaire = 0, chaude = 0, abaisse = 0;
          const hauts = new Map<string, number>();
          for (let k = 0; k < TIRAGES; k++) {
            const r = generateOutfitWithFallback(capsule, meteo, c.occasion, c.workMode, "Restaurant / date romantique", [], "homme", "Hiver", avant ? { sansReglesDeGrandFroid: true } : undefined);
            const pieces = r.ids.map((id) => capsule.find((i) => i.id === id)).filter((i): i is CatalogItem => Boolean(i));
            const ch = pieces.filter((p) => p.cat === "chaussures");
            if (!ch.length) sansPaire++;
            if (ch.some(estChaussureDeGrandFroid)) chaude++;
            if (r.formalityDowngraded) abaisse++;
            const h = pieces.find((p) => p.cat === "haut" || p.cat === "pull");
            if (h) hauts.set(h.name, (hauts.get(h.name) ?? 0) + 1);
          }
          const top = [...hauts].sort((a, b) => b[1] - a[1])[0];
          console.log(`  ${c.libelle.padEnd(12)} | ${avant ? "avant" : "après"} | ${String(sansPaire).padStart(10)} | ${String(chaude).padStart(12)} | ${String(abaisse).padStart(14)} | ${top ? `${top[0]} ×${top[1]}` : "—"}`);
        }
      }
    }
  });
});
