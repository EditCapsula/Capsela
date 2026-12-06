import { describe, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { rowToCatalogItem, type VestiaireRow } from "../src/lib/vestiaire";
import { CHALEUR_HORS_SAISON, computeDefaultCapsule, weatherForDay } from "../src/lib/capsule";
import { evaluateBlocking, generateOutfitWithFallback } from "../src/lib/logic";
import { formalityOf } from "../src/lib/attributes";
import { DATE_CONTEXTS, OCCASIONS, WORK_MODES } from "../src/lib/data";
import type { CatalogItem } from "../src/lib/catalog";
import type { DateContext, OccasionKey, WorkMode } from "../src/lib/types";
import type { StyleId } from "../src/lib/profile";
import { profilAudit } from "./harnaisAudit";

/*
 * AUDIT — LES CHEMISES ET PANTALONS HABILLÉS PAR STYLE (06/12/2026, pièces 1360 à 1373 créées GELÉES en attendant leurs images).
 * LECTURE SEULE : le dégel est simulé en mémoire. CONFIGURATION GELÉE : profil homme d'un seul style, capsule Hiver, -2°, 2°, 5°, 8°,
 * 12°, toutes les occasions, 3 tirages, dressing vide. Seul levier : les 14 pièces présentes ou non. Avant et après DANS LA MÊME
 * EXÉCUTION. Contrôle : evaluateBlocking (R-B7 exclue).
 */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SB_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const NOUVELLES = Array.from({ length: 14 }, (_, i) => 1360 + i);
const STYLES: StyleId[] = ["casual_chic", "classique_chic", "romantique", "boheme", "streetwear", "preppy", "glamour"];

describe("chemises et pantalons habillés par style", () => {
  it("mesure avant et après par style", async () => {
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) throw new Error("SUPABASE_URL et SB_SECRET_KEY sont requis.");
    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
    const { data: rows, error } = await supabase.from("vestiaire_universel").select("*").order("id", { ascending: true }).returns<VestiaireRow[]>();
    if (error) throw new Error(`Lecture impossible : ${error.message}`);
    const gelee = (r: VestiaireRow) => (r as VestiaireRow & { frozen?: boolean }).frozen === true;
    const lire = (rs: VestiaireRow[]) => rs.map(rowToCatalogItem).filter((it): it is CatalogItem => Boolean(it));
    const avant = lire(rows.filter((r) => !gelee(r)));
    const apres = lire(rows.filter((r) => !gelee(r) || NOUVELLES.includes(Number(r.id))));
    /*
     * Les corrections proposées après la première mesure (R-B4 et R-B2 en hausse) : une seule pièce ajustée ou ample par paire, et
     * l'occasion Travail retirée (elle ouvrait la chemise habillée au Télétravail). Simulées en mémoire, comme le dégel.
     */
    const CORRECTIONS: Record<number, Partial<CatalogItem>> = {
      101363: { coupe: undefined },
      101366: { coupe: undefined },
      101369: { name: "Pantalon de costume droit noir", coupe: undefined },
      101373: { coupe: undefined },
    };
    const corriger = (coupes: boolean, sansTravail: boolean) =>
      apres.map((p) =>
        NOUVELLES.includes(p.id - 100000)
          ? {
              ...p,
              ...(coupes ? CORRECTIONS[p.id] ?? {} : {}),
              ...(sansTravail ? { occasion: (p.occasion ?? []).filter((o) => o !== "travail_formel") } : {}),
            }
          : p
      );
    const VARIANTES: [string, CatalogItem[]][] = [
      ["brut", apres],
      ["coupes", corriger(true, false)],
      ["sans Travail", corriger(false, true)],
      ["coupes + sans Travail", corriger(true, true)],
    ];
    const nouvelles = apres.filter((p) => !avant.some((a) => a.id === p.id));
    console.log(`\n══ ${nouvelles.length} nouvelles pièces lues : ${nouvelles.map((p) => `${p.name} (#${p.id}, formalité ${formalityOf(p)})`).join(" ; ")}`);
    const sits: { occasion: OccasionKey; workMode: WorkMode; dateContext: DateContext; libelle: string }[] = [];
    for (const [occasion, libelle] of OCCASIONS) {
      if (occasion === "travail_formel") for (const m of WORK_MODES) sits.push({ occasion, workMode: m, dateContext: "Verre", libelle: `${libelle} · ${m}` });
      else if (occasion === "date") for (const [d] of DATE_CONTEXTS) sits.push({ occasion, workMode: "Présentiel", dateContext: d, libelle: `${libelle} · ${d}` });
      else sits.push({ occasion, workMode: "Présentiel", dateContext: "Verre", libelle });
    }
    const mesurer = (pool: CatalogItem[], style: StyleId) => {
      const profil = profilAudit({ gender: "homme", styles: [style] });
      let rb3 = 0;
      let autres = 0;
      let total = 0;
      let retenues = 0;
      let exemple = "";
      const regles = new Map<string, number>();
      const exemplesRegle = new Map<string, string>();
      for (const temp of [-2, 2, 5, 8, 12]) {
        const meteo = weatherForDay(temp, "Nuageux", "Hiver", CHALEUR_HORS_SAISON);
        const capsule = computeDefaultCapsule(profil, meteo, [], "Hiver", pool);
        if (temp === 2) retenues = capsule.filter((p) => NOUVELLES.map((n) => n + 100000).includes(p.id)).length;
        for (const s of sits)
          for (let t = 0; t < 3; t++) {
            const r = generateOutfitWithFallback(capsule, meteo, s.occasion, s.workMode, s.dateContext, [], "homme", "Hiver");
            const pieces = r.ids.map((id) => capsule.find((i) => i.id === id)).filter((i): i is CatalogItem => Boolean(i));
            const hits = evaluateBlocking(pieces, s.occasion, meteo, s.workMode, s.dateContext).filter((h) => h.id !== "R-B7");
            total++;
            if (hits.some((h) => h.id === "R-B3")) rb3++;
            if (hits.some((h) => h.id !== "R-B3")) autres++;
            for (const h of hits)
              if (h.id !== "R-B3") {
                regles.set(h.id, (regles.get(h.id) ?? 0) + 1);
                if (!exemplesRegle.has(h.id)) exemplesRegle.set(h.id, `${temp}° ${s.libelle} : ${pieces.map((p) => p.name).join(" + ")} — ${h.message}`);
              }
            if (temp === 2 && t === 0 && /Cérémonie/.test(s.libelle)) exemple = pieces.map((p) => p.name).join(" + ");
          }
      }
      return { rb3, autres, total, retenues, exemple, regles, exemplesRegle };
    };
    for (const style of STYLES) {
      const a = mesurer(avant, style);
      const ligne = VARIANTES.map(([nom, pool]) => {
        const b = mesurer(pool, style);
        return `${nom} R-B3 ${b.rb3} · autres ${b.autres} (${[...b.regles].map(([k, n]) => `${k}×${n}`).join(" ") || "—"})`;
      });
      console.log(`══ ${style} : avant R-B3 ${a.rb3} · autres ${a.autres} (${[...a.regles].map(([k, n]) => `${k}×${n}`).join(" ") || "—"})`);
      for (const l of ligne) console.log(`    ${l}`);
    }
  });
});
