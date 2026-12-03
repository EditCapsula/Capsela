import { describe, expect, it } from "vitest";
import { weatherForDay } from "../capsule";
import { formalityOf } from "../attributes";
import { generateOutfitWithFallback, robeDeVoyage } from "../logic";
import type { CategoryKey, Item, OccasionKey, ShoeType } from "../types";

// R-S33 (03/12/2026, signalé : une robe bordeaux épaules dénudées pour « Pour ton voyage » par 5° ; arbitré : « Robe ≤ 1 seulement »).
// Mesuré dans la MÊME exécution, sur le même pool, avec et sans le levier `robeHabilleeEnVoyage`.

const p = (id: number, cat: CategoryKey, name: string, over: Partial<Item> = {}): Item =>
  ({ id, name, cat, color: "Noir", hex: "#2A2724", season: "Toutes saisons", worn: null, matiere: "Coton", ...over }) as Item;
const ROBE_EPAULES = 3001;
const ROBE_HABILLEE = 3002;
const ROBE_PULL = 3003;
const BASE: Item[] = [
  p(3010, "haut", "T-shirt manches longues", { manches: "longues" }),
  p(3011, "pantalon", "Pantalon jogger"),
  p(3012, "pull", "Gilet en maille"),
  p(3013, "manteau", "Manteau en laine"),
  p(3014, "chaussures", "Baskets blanches", { shoeType: "Baskets" as ShoeType }),
  p(3015, "sac", "Sac à dos", { sacType: "Sac à dos" }),
];
const robeEpaules = p(ROBE_EPAULES, "robe", "Robe épaules dénudées bordeaux", { color: "Bordeaux", hex: "#6B1F2A" });
const robeHabillee = p(ROBE_HABILLEE, "robe", "Robe fourreau", { niveauFormalite: 3, manches: "longues" });
const robePull = p(ROBE_PULL, "robe", "Robe pull", { manches: "longues" });
const froid = weatherForDay(5, "Brumeux", "Hiver");
const taux = (pool: Item[], occ: OccasionKey, id: number, robeHabilleeEnVoyage?: boolean, meteo = froid) => {
  let n = 0;
  for (let i = 0; i < 300; i++)
    if (generateOutfitWithFallback(pool, meteo, occ, "Présentiel", "Verre", [], "femme", null, robeHabilleeEnVoyage ? { robeHabilleeEnVoyage } : undefined).ids.includes(id)) n++;
  return n;
};

describe("R-S33 — une robe de voyage", () => {
  it("robeDeVoyage : décontractée, épaules et bras couverts par temps frais", () => {
    expect(robeDeVoyage(robeEpaules, 5)).toBe(false);
    expect(robeDeVoyage(robeEpaules, 26)).toBe(true);
    expect(robeDeVoyage(robeHabillee, 26)).toBe(false);
    expect(robeDeVoyage(robePull, 5)).toBe(true);
    expect(robeDeVoyage(p(1, "robe", "Robe t-shirt", { manches: "courtes" }), 10)).toBe(false);
  });

  it("par 5°, ni la robe épaules dénudées ni la robe habillée ; sans la règle, elles sortaient", () => {
    for (const robe of [robeEpaules, robeHabillee]) {
      const pool = [...BASE, robe];
      expect(taux(pool, "voyage", robe.id)).toBe(0);
      expect(taux(pool, "voyage", robe.id, true)).toBeGreaterThan(0);
    }
  });

  it("une robe pull reste proposée, et passe avant la robe épaules dénudées", () => {
    const pool = [...BASE, robeEpaules, robePull];
    expect(taux(pool, "voyage", ROBE_PULL)).toBeGreaterThan(0);
    expect(taux(pool, "voyage", ROBE_EPAULES)).toBe(0);
  });

  it("sans haut ni bas décontractés, la robe reste : toujours une tenue", () => {
    const pool = [robeEpaules, ...BASE.filter((i) => i.cat !== "haut" && i.cat !== "pantalon")];
    expect(taux(pool, "voyage", ROBE_EPAULES)).toBe(300);
  });

  it("les autres occasions ne changent pas", () => {
    expect(taux([...BASE, robeEpaules], "quotidien", ROBE_EPAULES)).toBeGreaterThan(0);
  });

  it("une robe du dressing déclarée Soirée vaut au moins 2, et n'est pas une robe de voyage (03/12/2026)", () => {
    const soiree = p(3020, "robe", "Robe bordeaux", { occasion: ["soiree"], manches: "longues" });
    expect(formalityOf(soiree)).toBe(2);
    expect(robeDeVoyage(soiree, 26)).toBe(false);
    expect(formalityOf({ ...soiree, occasion: ["quotidien"] })).toBe(1);
    expect(formalityOf({ ...soiree, niveauFormalite: 1 })).toBe(1);
    expect(formalityOf({ ...soiree, name: "Robe en soie" })).toBe(4);
    expect(formalityOf(p(3021, "jupe", "Jupe noire", { occasion: ["soiree"] }))).toBe(1);
    const pool = [...BASE, soiree];
    expect(taux(pool, "voyage", 3020)).toBe(0);
  });
});
