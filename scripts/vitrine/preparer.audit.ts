import { describe, it } from "vitest";
import { mkdirSync, writeFileSync } from "fs";
import { createClient } from "@supabase/supabase-js";
import { rowToCatalogItem, type VestiaireRow } from "../../src/lib/vestiaire";
import { computeDefaultCapsule, currentSeasonKey, weatherForDay } from "../../src/lib/capsule";
import { lireJoursPrevision } from "../../src/lib/weather";
import { formalityOf } from "../../src/lib/attributes";
import type { CatalogItem } from "../../src/lib/catalog";
import type { CategoryKey, Item } from "../../src/lib/types";
import { profilAudit } from "../harnaisAudit";

/*
 * LES DONNÉES DE LA VITRINE (04/12/2026, cf. src/lib/vitrine.ts) — LECTURE SEULE. Écrit public/vitrine/donnees.json, que l'app
 * construite avec NEXT_PUBLIC_VITRINE=1 lit pour les captures des stores : le vrai catalogue (hors pièces gelées), un dressing d'exemple
 * par genre (des pièces de la capsule du profil de démo, chacune avec son image), la météo réelle de Paris et sa prévision, demandées à
 * la fonction `weather`. Rien n'est écrit dans la base. Lancé par captures-stores.yml, jamais commité.
 */
const URL_SB = process.env.SUPABASE_URL;
const CLE = process.env.SB_SECRET_KEY;
/** Les destinations de valise des captures (captures.mjs) : leur prévision réelle est préparée avec le reste. */
const DESTINATIONS = ["Bangkok"];
const STYLES = (process.env.VITRINE_STYLES || "minimaliste,casual_chic").split(",");
/** Ce qu'un dressing d'exemple garde de chaque catégorie : de quoi remplir l'écran sans répéter. */
const PAR_CATEGORIE: Partial<Record<CategoryKey, number>> = { haut: 4, pull: 3, pantalon: 2, jean: 2, jupe: 1, robe: 2, veste: 2, manteau: 1, chaussures: 3, sac: 2 };

function dressingDe(capsule: CatalogItem[]): Item[] {
  const out: Item[] = [];
  const compte = new Map<string, number>();
  for (const p of capsule) {
    if (!p.imageUrl) continue;
    // Pas de pièce de sport en vitrine (04/12/2026, demandé : « enlève les pièces de sport ») : brassière, legging, baskets de sport…
    if (formalityOf(p) === 0 || /sport|brassi|legging|jogging|running|training|fitness|yoga|cycliste/i.test(`${p.subtype ?? ""} ${p.name}`)) continue;
    const max = PAR_CATEGORIE[p.cat] ?? 0;
    const n = compte.get(p.cat) ?? 0;
    if (n >= max) continue;
    compte.set(p.cat, n + 1);
    // Une pièce « du dressing » : un id hors de la plage du catalogue (isCatalogId), sa photo celle du catalogue.
    out.push({ ...p, id: out.length + 1, photoUrl: p.imageUrl, worn: null } as Item);
  }
  return out;
}

describe("vitrine — données des captures", () => {
  it("écrit public/vitrine/donnees.json", async () => {
    if (!URL_SB || !CLE) throw new Error("SUPABASE_URL et SB_SECRET_KEY sont requis.");
    const sb = createClient(URL_SB, CLE);
    const { data: rows, error } = await sb.from("vestiaire_universel").select("*").order("id", { ascending: true }).returns<VestiaireRow[]>();
    if (error) throw new Error(`Lecture impossible : ${error.message}`);
    const lignes = rows.filter((r) => (r as VestiaireRow & { frozen?: boolean }).frozen !== true);
    const pool = lignes.map(rowToCatalogItem).filter((it): it is CatalogItem => Boolean(it));

    const { data: meteo } = await sb.functions.invoke("weather", { body: { city: "Paris" } });
    const { data: prev } = await sb.functions.invoke("weather", { body: { city: "Paris", mode: "forecast" } });
    const temp = typeof meteo?.temp === "number" ? meteo.temp : 12;
    const saison = currentSeasonKey();
    const w = weatherForDay(temp, typeof meteo?.label === "string" ? meteo.label : "Nuageux", saison);

    const dressing = {
      femme: dressingDe(computeDefaultCapsule(profilAudit({ gender: "femme", styles: STYLES }), w, [], saison, pool)),
      homme: dressingDe(computeDefaultCapsule(profilAudit({ gender: "homme", styles: STYLES }), w, [], saison, pool)),
    };
    const donnees = {
      lignes,
      dressing,
      meteo: typeof meteo?.temp === "number" ? { city: "Paris", country: "FR", temp: meteo.temp, label: meteo.label } : null,
      prevision: Array.isArray(prev?.slots)
        ? { city: "Paris", country: "FR", timezone: prev.timezone ?? 3600, slots: prev.slots, jours: lireJoursPrevision(prev.jours) }
        : null,
    };
    // La prévision réelle de chaque destination de valise : sans elle, la valise de Bangkok recevait la météo de Paris.
    const previsions: Record<string, unknown> = {};
    for (const ville of DESTINATIONS) {
      const { data: p } = await sb.functions.invoke("weather", { body: { city: ville, mode: "forecast" } });
      if (Array.isArray(p?.slots)) {
        previsions[ville.toLowerCase()] = { city: ville, country: p.country ?? "", timezone: p.timezone ?? 0, slots: p.slots, jours: lireJoursPrevision(p.jours) };
      }
      console.log(`Prévision ${ville} : ${Array.isArray(p?.slots) ? p.slots.length + " créneaux" : "absente"}.`);
    }
    Object.assign(donnees, { previsions });
    mkdirSync("public/vitrine", { recursive: true });
    writeFileSync("public/vitrine/donnees.json", JSON.stringify(donnees));
    console.log(`Vitrine : ${lignes.length} lignes, dressing femme ${dressing.femme.length}, homme ${dressing.homme.length}, météo ${donnees.meteo ? `${donnees.meteo.temp}° ${donnees.meteo.label}` : "absente"}, prévision ${donnees.prevision ? donnees.prevision.slots.length + " créneaux" : "absente"}.`);
  });
});
