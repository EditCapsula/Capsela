import { describe, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { rowToCatalogItem, type VestiaireRow } from "../src/lib/vestiaire";
import { CHALEUR_HORS_SAISON, computeDefaultCapsule, estDeSaison, styleFit, weatherForDay } from "../src/lib/capsule";
import { formalityOf } from "../src/lib/attributes";
import { STYLE_ID_TO_CATALOG_LABEL } from "../src/lib/profile";
import type { CatalogItem } from "../src/lib/catalog";
import { assertCatalogueStyles, profilAudit } from "./harnaisAudit";

/*
 * AUDIT — LES PIÈCES HABILLÉES DE LA CAPSULE HOMME D'HIVER (05/12/2026, choix de la propriétaire après la recette homme Minimaliste +
 * Casual chic : « ajouter une pièce plus habillée »). LECTURE SEULE. Restaurant / date romantique et Cérémonie demandent une formalité de
 * 4 (effectiveFormality) ; la capsule n'a que du 3 (blazer, pantalons). Quelles pièces homme de formalité 4 le catalogue a-t-il, dans
 * quels styles, de saison en hiver ou non — et la capsule en retient-elle une ?
 */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SB_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

describe("pièces habillées homme", () => {
  it("liste les pièces de formalité 4 et la capsule", async () => {
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) throw new Error("SUPABASE_URL et SB_SECRET_KEY sont requis.");
    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
    const { data: rows, error } = await supabase.from("vestiaire_universel").select("*").order("id", { ascending: true }).returns<VestiaireRow[]>();
    if (error) throw new Error(`Lecture impossible : ${error.message}`);
    const pool = rows.filter((r) => (r as VestiaireRow & { frozen?: boolean }).frozen !== true).map(rowToCatalogItem).filter((it): it is CatalogItem => Boolean(it));
    assertCatalogueStyles(pool, ["minimaliste", "casual_chic"]);
    const labels = ["minimaliste", "casual_chic"].map((s) => STYLE_ID_TO_CATALOG_LABEL[s as "minimaliste"]);
    const meteo = weatherForDay(2, "Nuageux", "Hiver", CHALEUR_HORS_SAISON);
    const habillees = pool.filter((p) => (p.genre ?? "") !== "femme" && formalityOf(p) >= 4 && ["haut", "pull", "pantalon", "veste"].includes(p.cat));
    console.log(`\n══ ${habillees.length} pièces non « femme » de formalité 4 et plus (haut, pull, pantalon, veste)`);
    for (const c of habillees)
      console.log(
        `  #${c.id} [${c.cat}] ${c.name} · genre ${c.genre ?? "?"} · styles ${(c.styleTags ?? []).join(", ") || "aucun"} · saison ${c.season} · hiver : ${estDeSaison(c, meteo)} · bornes ${c.meteoMinTemp ?? "–"}/${c.meteoMaxTemp ?? "–"} · formalité ${formalityOf(c)} · nos styles : ${labels.some((l) => l && styleFit(c, l))}`
      );
    const capsule = computeDefaultCapsule(profilAudit({ gender: "homme", styles: ["minimaliste", "casual_chic"] }), meteo, [], "Hiver", pool);
    console.log(`\n══ capsule homme hiver à 2° : formalité max ${Math.max(...capsule.map(formalityOf))} ; pièces de 3 et plus : ${capsule.filter((p) => formalityOf(p) >= 3).map((p) => `${p.name} (#${p.id}, ${formalityOf(p)})`).join(", ")}`);
  });
});
