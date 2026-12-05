import { describe, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { rowToCatalogItem, type VestiaireRow } from "../src/lib/vestiaire";
import { CHALEUR_HORS_SAISON, computeDefaultCapsule, weatherForDay } from "../src/lib/capsule";
import { evaluateBlocking, generateOutfitWithFallback } from "../src/lib/logic";
import { DATE_CONTEXTS, OCCASIONS, WORK_MODES } from "../src/lib/data";
import type { CatalogItem } from "../src/lib/catalog";
import type { DateContext, OccasionKey, WorkMode } from "../src/lib/types";
import { assertCatalogueStyles, profilAudit } from "./harnaisAudit";

/*
 * AUDIT — RETAGUER DES PIÈCES HABILLÉES POUR LA CAPSULE HOMME (05/12/2026, après pieces-habillees-homme.audit.ts : aucune pièce homme de
 * formalité 4 en Minimaliste ni Casual chic). LECTURE SEULE : les retags sont simulés en mémoire, rien n'est écrit.
 *
 * CONFIGURATION GELÉE (règle d'audit) : profil homme Minimaliste + Casual chic, capsule Hiver, -2°, 2°, 5°, 8°, 12°, toutes les
 * occasions (modes de travail et rendez-vous compris), 3 tirages par case, dressing vide. Seul levier : le style « Minimaliste »
 * ajouté à certaines pièces. Baseline, chaque pièce seule et les combinaisons, DANS LA MÊME EXÉCUTION, sur le même pool. Contrôle :
 * evaluateBlocking (R-B7 exclue, comme la recette) — les autres contrôles de la recette ne sont pas repris ici.
 */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SB_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const TEMPERATURES = [-2, 2, 5, 8, 12];
const TIRAGES = 3;
const VARIANTES: [string, number[]][] = [
  ["baseline", []],
  ["+ chemise habillée 1276", [101276]],
  ["+ pantalon habillé 1291", [101291]],
  ["+ blazer texturé 1267", [101267]],
  ["+ 1276 + 1291", [101276, 101291]],
  ["+ 1276 + 1291 + 1267", [101276, 101291, 101267]],
  // Hypothèse : Restaurant échoue parce que 1276 et 1291 ne déclarent pas l'occasion « date » (declaredOccasionOk).
  ["+ 1276 + 1291, occasion date ajoutée", [101276, 101291]],
];
/** Les variantes qui ajoutent aussi l'occasion « date » aux pièces retaguées. */
const AVEC_DATE = new Set(["+ 1276 + 1291, occasion date ajoutée"]);

describe("retag habillé homme", () => {
  it("mesure les écarts par variante", async () => {
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) throw new Error("SUPABASE_URL et SB_SECRET_KEY sont requis.");
    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
    const { data: rows, error } = await supabase.from("vestiaire_universel").select("*").order("id", { ascending: true }).returns<VestiaireRow[]>();
    if (error) throw new Error(`Lecture impossible : ${error.message}`);
    const base = rows.filter((r) => (r as VestiaireRow & { frozen?: boolean }).frozen !== true).map(rowToCatalogItem).filter((it): it is CatalogItem => Boolean(it));
    assertCatalogueStyles(base, ["minimaliste", "casual_chic"]);
    const profil = profilAudit({ gender: "homme", styles: ["minimaliste", "casual_chic"] });
    const sits: { occasion: OccasionKey; workMode: WorkMode; dateContext: DateContext; libelle: string }[] = [];
    for (const [occasion, libelle] of OCCASIONS) {
      if (occasion === "travail_formel") for (const m of WORK_MODES) sits.push({ occasion, workMode: m, dateContext: "Verre", libelle: `${libelle} · ${m}` });
      else if (occasion === "date") for (const [d] of DATE_CONTEXTS) sits.push({ occasion, workMode: "Présentiel", dateContext: d, libelle: `${libelle} · ${d}` });
      else sits.push({ occasion, workMode: "Présentiel", dateContext: "Verre", libelle });
    }
    for (const [nom, ids] of VARIANTES) {
      const pool = base.map((p) =>
        ids.includes(p.id)
          ? { ...p, styleTags: [...(p.styleTags ?? []), "Minimaliste"], ...(AVEC_DATE.has(nom) ? { occasion: [...new Set([...(p.occasion ?? []), "date" as OccasionKey])] } : {}) }
          : p
      );
      let total = 0;
      let rb3 = 0;
      let autres = 0;
      const exemples = new Map<string, string>();
      const parSituation = new Map<string, number>();
      for (const temp of TEMPERATURES) {
        const meteo = weatherForDay(temp, "Nuageux", "Hiver", CHALEUR_HORS_SAISON);
        const capsule = computeDefaultCapsule(profil, meteo, [], "Hiver", pool);
        for (const s of sits)
          for (let t = 0; t < TIRAGES; t++) {
            const r = generateOutfitWithFallback(capsule, meteo, s.occasion, s.workMode, s.dateContext, [], "homme", "Hiver");
            const pieces = r.ids.map((id) => capsule.find((i) => i.id === id)).filter((i): i is CatalogItem => Boolean(i));
            const hits = evaluateBlocking(pieces, s.occasion, meteo, s.workMode, s.dateContext).filter((h) => h.id !== "R-B7");
            total++;
            if (hits.some((h) => h.id === "R-B3")) {
              rb3++;
              parSituation.set(`${s.libelle} ${temp}°`, (parSituation.get(`${s.libelle} ${temp}°`) ?? 0) + 1);
            }
            if (hits.some((h) => h.id !== "R-B3")) autres++;
            if (/Restaurant|Cérémonie/.test(s.libelle) && temp === 2 && t === 0) exemples.set(s.libelle, pieces.map((p) => p.name).join(" + "));
          }
        if (temp === 2 && ids.length) console.log(`  [${nom}] capsule à 2° retient : ${ids.map((id) => (capsule.some((p) => p.id === id) ? `#${id} oui` : `#${id} non`)).join(", ")}`);
      }
      console.log(`══ ${nom} : R-B3 ${rb3}/${total} · autres écarts ${autres}`);
      console.log(`    R-B3 par case : ${[...parSituation].map(([k, n]) => `${k} ×${n}`).join(" ; ")}`);
      for (const [l, e] of exemples) console.log(`    2° ${l} : ${e}`);
    }
  });
});
