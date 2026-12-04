import { describe, expect, it } from "vitest";
import { CHALEUR_HORS_SAISON, weatherForDay } from "../capsule";
import { generateOutfitWithFallback } from "../logic";
import { item } from "./fixtures";
import type { Item, OccasionKey } from "../types";

// R-S29 POSSIBLE (04/12/2026, relevé à la recette homme Minimaliste + Casual chic d'hiver : en Travail, Rendez-vous et Cérémonie, un
// « Sweat col rond premium » tiré comme haut exigeait des baskets (R-S29), que l'occasion écarte : la tenue partait sans chaussures).
// Mesuré dans la MÊME exécution, sur le même pool, avec et sans le levier `sportPossibleIgnore`.

const H = { genre: "homme" } as const;
const SWEAT = 100805;
const POOL: Item[] = [
  item({ id: 100813, category: "chaussures", name: "Bottines en cuir · Chelsea", sous_type: "Bottines", niveau_formalite: "casual_chic", saison_capsule: "Automne, Hiver", ...H }),
  item({ id: 100519, category: "chaussures", name: "Baskets blanches", sous_type: "Baskets", niveau_formalite: "decontracte", ...H }),
  item({ id: 100451, category: "hauts", name: "T-shirt coton col rond", sous_type: "T-shirt col rond", niveau_formalite: "decontracte", role_piece: "base", ...H }),
  item({ id: SWEAT, category: "hauts", name: "Sweat col rond premium", sous_type: "Sweat", niveau_formalite: "decontracte", role_piece: "calque", ...H }),
  item({ id: 100619, category: "pantalons", name: "Pantalon à pinces", sous_type: "Pantalon à pinces", niveau_formalite: "business_casual", ...H }),
  item({ id: 100756, category: "sacs", name: "Sac crossbody", sous_type: "Sac crossbody", niveau_formalite: "decontracte", ...H }),
];
// rowToCatalogItem décale les identifiants du catalogue : le sweat est retrouvé par son nom.
const ID_SWEAT = POOL.find((p) => p.name === "Sweat col rond premium")!.id;
const meteo = weatherForDay(10, "Nuageux", "Hiver", CHALEUR_HORS_SAISON);
const mesurer = (occ: OccasionKey, avant: boolean) => {
  let sansPaire = 0, sweat = 0;
  for (let i = 0; i < 80; i++) {
    const r = generateOutfitWithFallback(POOL, meteo, occ, "Présentiel", "Restaurant / date romantique", [], "homme", "Hiver", avant ? { sportPossibleIgnore: true } : undefined);
    if (!r.ids.some((id) => POOL.find((p) => p.id === id)?.cat === "chaussures")) sansPaire++;
    if (r.ids.includes(ID_SWEAT)) sweat++;
  }
  return { sansPaire, sweat };
};

describe("un vêtement de sport n'est tiré que s'il peut être chaussé", () => {
  it("en Travail et en Rendez-vous, plus jamais de tenue sans chaussures ; avant, le sweat en laissait", () => {
    let avant = 0;
    for (const occ of ["travail_formel", "date"] as OccasionKey[]) {
      const apres = mesurer(occ, false);
      expect(apres.sansPaire).toBe(0);
      expect(apres.sweat).toBe(0);
      avant += mesurer(occ, true).sansPaire;
    }
    expect(avant).toBeGreaterThan(0);
  });

  it("en Quotidien, où les baskets sont admises, le sweat reste possible", () => {
    expect(mesurer("quotidien", false).sweat).toBeGreaterThan(0);
  });
});

// R-S37 (04/12/2026, choix « 1 » de la propriétaire après la recette homme d'hiver) : sous 12°, un pull de rôle « base » peut être le
// haut principal. Mesuré dans la même exécution, avec et sans le levier `sansPullHautPrincipalParLeFroid`.
describe("par temps froid, un pull peut être le haut principal", () => {
  const pullV = item({ id: 100503, category: "pulls_gilets", name: "Pull col V", sous_type: "Pull col V", niveau_formalite: "casual_chic", role_piece: "base", ...H });
  const pool = [...POOL, pullV];
  const froid = weatherForDay(2, "Nuageux", "Hiver", CHALEUR_HORS_SAISON);
  const tenues = (avant: boolean) => {
    let pullSeul = 0;
    for (let i = 0; i < 60; i++) {
      const r = generateOutfitWithFallback(pool, froid, "travail_formel", "Présentiel", "Verre", [], "homme", "Hiver", avant ? { sansPullHautPrincipalParLeFroid: true } : undefined);
      const pieces = r.ids.map((id) => pool.find((p) => p.id === id)!);
      if (pieces.some((p) => p.id === pullV.id) && !pieces.some((p) => p.cat === "haut")) pullSeul++;
    }
    return pullSeul;
  };
  it("en Travail à 2°, le pull col V fait le haut ; avant, jamais sans un haut dessous", () => {
    expect(tenues(false)).toBeGreaterThan(0);
    expect(tenues(true)).toBe(0);
  });
});
