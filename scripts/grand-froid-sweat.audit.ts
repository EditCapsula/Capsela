import { describe, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { rowToCatalogItem, type VestiaireRow } from "../src/lib/vestiaire";
import { CHALEUR_HORS_SAISON, computeDefaultCapsule, weatherForDay } from "../src/lib/capsule";
import { estChaussureDeGrandFroid, estContexteMaison, evaluateBlocking, generateOutfitWithFallback, SEUIL_GRAND_FROID, type LeviersMesure } from "../src/lib/logic";
import { vetementDeSport } from "../src/lib/attributes";
import { DATE_CONTEXTS, OCCASIONS, WORK_MODES } from "../src/lib/data";
import type { CatalogItem } from "../src/lib/catalog";
import type { DateContext, OccasionKey, WorkMode } from "../src/lib/types";
import type { StyleId } from "../src/lib/profile";
import { profilAudit } from "./harnaisAudit";

/*
 * AUDIT — UN SWEAT PAR GRAND FROID (06/12/2026, recette homme Streetwear : 18 tenues en baskets à 5° et moins). LECTURE SEULE.
 * CONFIGURATION GELÉE : profils homme d'un style, capsule Hiver, -2°, 2°, 5°, 8°, 12°, toutes les occasions, 3 tirages, dressing vide.
 * Seul levier : sportPossibleSansGrandFroid (true = avant). Avant et après DANS LA MÊME EXÉCUTION. Compté : tenues de grand froid
 * (≤ 5°, hors sport et maison) sans bottines ni bottes ; tenues avec un sweat ; écarts evaluateBlocking (R-B7 exclue).
 */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SB_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
/** Les profils mesurés : un style, ou deux séparés par une virgule. */
const PROFILS = ["streetwear", "casual_chic", "romantique", "boheme", "glamour", "preppy", "classique_chic", "minimaliste,casual_chic"];

describe("sweat par grand froid", () => {
  it("avant / après", async () => {
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) throw new Error("SUPABASE_URL et SB_SECRET_KEY sont requis.");
    const { data: rows, error } = await createClient(SUPABASE_URL, SERVICE_ROLE_KEY).from("vestiaire_universel").select("*").order("id", { ascending: true }).returns<VestiaireRow[]>();
    if (error) throw new Error(error.message);
    const pool = rows.filter((r) => (r as VestiaireRow & { frozen?: boolean }).frozen !== true).map(rowToCatalogItem).filter((it): it is CatalogItem => Boolean(it));
    const sits: { occasion: OccasionKey; workMode: WorkMode; dateContext: DateContext }[] = [];
    for (const [occasion] of OCCASIONS) {
      if (occasion === "travail_formel") for (const m of WORK_MODES) sits.push({ occasion, workMode: m, dateContext: "Verre" });
      else if (occasion === "date") for (const [d] of DATE_CONTEXTS) sits.push({ occasion, workMode: "Présentiel", dateContext: d });
      else sits.push({ occasion, workMode: "Présentiel", dateContext: "Verre" });
    }
    for (const styles of PROFILS.map((p) => p.split(",") as StyleId[])) {
      const profil = profilAudit({ gender: "homme", styles });
      const mesurer = (leviers: LeviersMesure | undefined) => {
        let sansChaudes = 0, sweats = 0, ecarts = 0, manques = 0;
        const regles = new Map<string, number>();
        for (const temp of [-2, 2, 5, 8, 12]) {
          const meteo = weatherForDay(temp, "Nuageux", "Hiver", CHALEUR_HORS_SAISON);
          const capsule = computeDefaultCapsule(profil, meteo, [], "Hiver", pool);
          for (const s of sits)
            for (let t = 0; t < 3; t++) {
              const r = generateOutfitWithFallback(capsule, meteo, s.occasion, s.workMode, s.dateContext, [], "homme", "Hiver", leviers);
              const pieces = r.ids.map((id) => capsule.find((i) => i.id === id)).filter((i): i is CatalogItem => Boolean(i));
              const froid = temp <= SEUIL_GRAND_FROID && s.occasion !== "sport" && !estContexteMaison(s.occasion, s.workMode);
              if (froid && !pieces.some(estChaussureDeGrandFroid)) sansChaudes++;
              if (pieces.some((p) => p.cat !== "chaussures" && vetementDeSport(p))) sweats++;
              const hits = evaluateBlocking(pieces, s.occasion, meteo, s.workMode, s.dateContext).filter((h) => h.id !== "R-B7");
              if (hits.length) ecarts++;
              for (const h of hits) regles.set(h.id, (regles.get(h.id) ?? 0) + 1);
              if (r.missingCats?.length) manques++;
            }
        }
        return `grand froid sans bottines ${sansChaudes} · tenues avec un vêtement de sport ${sweats} · écarts ${ecarts} (${[...regles].map(([k, n]) => `${k}×${n}`).join(" ") || "—"}) · manques ${manques}`;
      };
      console.log(`══ ${styles.join("+")}\n    avant : ${mesurer({ sportPossibleSansGrandFroid: true })}\n    après : ${mesurer(undefined)}`);
    }
  });
});
