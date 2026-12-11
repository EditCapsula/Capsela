import { describe, expect, it } from "vitest";
import { weatherForDay } from "../capsule";
import { generateOutfitWithFallback } from "../logic";
import type { CategoryKey, Item, OccasionKey, ShoeType } from "../types";

// R-B22 bis (11/12/2026, arbitré par la propriétaire : « les sandales peuvent se porter en hiver lors d'une soirée avec des collants »,
// puis « collants si avec jupe, sinon pantalon », et « si les sandales ne sont pas noires, n'applique pas la règle »). Mesuré dans la même exécution, avec et sans le levier qui rend la règle d'avant.

const H = { season: "Automne / Hiver", saisons: ["Automne", "Hiver"] } as Partial<Item>;
const p = (id: number, cat: CategoryKey, name: string, over: Partial<Item> = {}): Item =>
  ({ id, name, cat, color: "Noir", hex: "#2A2724", season: "Toutes saisons", worn: null, ...over }) as Item;
const SANDALES = 90;
const COLLANTS = 91;
const base = (bas: Item): Item[] => [
  p(1, "haut", "Top en satin", { ...H, subtype: "Top" }),
  bas,
  p(SANDALES, "chaussures", "Sandales à talons noires", { season: "Printemps / Été", saisons: ["Printemps", "Été"], shoeType: "Sandales à talons" as ShoeType }),
  p(5, "sac", "Pochette", { ...H, sacType: "Pochette" }),
  p(COLLANTS, "accessoire", "Collants opaques", { ...H, accessoireType: "Collants" }),
];
const JUPE = p(2, "jupe", "Jupe midi en satin", H);
const PANTALON = p(3, "pantalon", "Pantalon large noir", H);

const tirages = (pool: Item[], occ: OccasionKey, temp: number, label = "Nuageux", sansRegle = false) => {
  const w = weatherForDay(temp, label, "Hiver");
  let avecSandales = 0;
  let avecSandalesEtCollants = 0;
  for (let i = 0; i < 120; i++) {
    const { ids } = generateOutfitWithFallback(pool, w, occ, "Présentiel", "Verre", [], "femme", null, sansRegle ? { sansSandalesAvecCollants: true } : undefined);
    if (ids.includes(SANDALES)) {
      avecSandales++;
      if (ids.includes(COLLANTS)) avecSandalesEtCollants++;
    }
  }
  return { avecSandales, avecSandalesEtCollants };
};

describe("R-B22 bis — des sandales à talons en soirée d'hiver", () => {
  it("avec une jupe : les sandales sont proposées, toujours avec des collants ; avant, jamais", () => {
    const apres = tirages(base(JUPE), "soiree", 5);
    expect(apres.avecSandales).toBeGreaterThan(0);
    expect(apres.avecSandalesEtCollants).toBe(apres.avecSandales);
    expect(tirages(base(JUPE), "soiree", 5, "Nuageux", true).avecSandales).toBe(0);
  });

  it("avec un pantalon : les sandales sont proposées, sans collants", () => {
    const apres = tirages(base(PANTALON), "soiree", 5);
    expect(apres.avecSandales).toBeGreaterThan(0);
    expect(apres.avecSandalesEtCollants).toBe(0);
  });

  it("des sandales qui ne sont pas noires : la règle ne s'applique pas", () => {
    const rouges = base(JUPE).map((i) => (i.id === SANDALES ? { ...i, name: "Sandales rouges à talons", color: "Rouge" } : i));
    expect(tirages(rouges, "soiree", 5).avecSandales).toBe(0);
  });

  it("jamais sous la pluie, ni hors de la soirée", () => {
    expect(tirages(base(JUPE), "soiree", 5, "Pluvieux").avecSandales).toBe(0);
    expect(tirages(base(JUPE), "quotidien", 5).avecSandales).toBe(0);
    expect(tirages(base(JUPE), "date", 5).avecSandales).toBe(0);
  });
});
