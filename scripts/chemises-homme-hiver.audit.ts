import { describe, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { rowToCatalogItem, type VestiaireRow } from "../src/lib/vestiaire";
import { CHALEUR_HORS_SAISON, computeDefaultCapsule, estDeSaison, styleFit, weatherForDay } from "../src/lib/capsule";
import { formalityOf } from "../src/lib/attributes";
import { STYLE_ID_TO_CATALOG_LABEL } from "../src/lib/profile";
import type { CatalogItem } from "../src/lib/catalog";
import { assertCatalogueStyles, profilAudit } from "./harnaisAudit";

/*
 * AUDIT — LES CHEMISES DE LA CAPSULE HOMME D'HIVER (04/12/2026, choix « 2 » de la propriétaire après la recette homme Minimaliste +
 * Casual chic : « une chemise dans la capsule homme d'hiver »). LECTURE SEULE. Avant de toucher à la composition de la capsule : quelles
 * chemises homme le catalogue a-t-il dans ces deux styles, sont-elles de saison en hiver, et pourquoi la capsule n'en retient aucune ?
 */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SB_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

describe("chemises homme d'hiver", () => {
  it("liste les candidates et la capsule", async () => {
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) throw new Error("SUPABASE_URL et SB_SECRET_KEY sont requis.");
    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
    const { data: rows, error } = await supabase.from("vestiaire_universel").select("*").order("id", { ascending: true }).returns<VestiaireRow[]>();
    if (error) throw new Error(`Lecture impossible : ${error.message}`);
    const pool = rows.filter((r) => (r as VestiaireRow & { frozen?: boolean }).frozen !== true).map(rowToCatalogItem).filter((it): it is CatalogItem => Boolean(it));
    assertCatalogueStyles(pool, ["minimaliste", "casual_chic"]);
    const profil = profilAudit({ gender: "homme", styles: ["minimaliste", "casual_chic"] });
    const meteo = weatherForDay(2, "Nuageux", "Hiver", CHALEUR_HORS_SAISON);
    const labels = ["minimaliste", "casual_chic"].map((s) => STYLE_ID_TO_CATALOG_LABEL[s as "minimaliste"]);
    const chemises = pool.filter((p) => p.cat === "haut" && /chemise|oxford|surchemise/i.test(`${p.subtype ?? ""} ${p.name}`) && (p.genre ?? "") !== "femme");
    console.log(`\n══ ${chemises.length} chemises non « femme » au catalogue`);
    for (const c of chemises)
      console.log(`  #${c.id} ${c.name} · genre ${c.genre ?? "?"} · styles ${(c.styleTags ?? []).join(", ") || "aucun"} · saison ${c.season} · de saison en hiver : ${estDeSaison(c, meteo)} · bornes ${c.meteoMinTemp ?? "–"}/${c.meteoMaxTemp ?? "–"} · formalité ${formalityOf(c)} · dans nos styles : ${labels.some((l) => l && styleFit(c, l))}`);
    const capsule = computeDefaultCapsule(profil, meteo, [], "Hiver", pool);
    console.log(`\n══ capsule homme hiver à 2° : ${capsule.length} pièces, hauts : ${capsule.filter((p) => p.cat === "haut").map((p) => `${p.name} (#${p.id})`).join(", ")}`);
  });
});
