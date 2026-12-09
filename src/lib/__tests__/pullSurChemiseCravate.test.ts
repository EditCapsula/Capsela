import { describe, expect, it } from "vitest";
import { weatherForDay } from "../capsule";
import { detectAccessoireType } from "../attributes";
import { SEUIL_TROIS_COUCHES, generateOutfitWithFallback, type LeviersMesure } from "../logic";
import type { CategoryKey, Item, OccasionKey, ShoeType } from "../types";

// R-S38 (pull sur la chemise) et R-S39 (cravate des tenues habillées), 09/12/2026. Chaque règle est mesurée dans la MÊME exécution,
// sur le même pool, avec et sans son levier (`sansPullSurChemise`, `sansCravate`).

const p = (id: number, cat: CategoryKey, name: string, over: Partial<Item> = {}): Item =>
  ({ id, name, cat, color: "Marine", hex: "#1F2A44", season: "Toutes saisons", worn: null, matiere: "Coton", ...over }) as Item;
const CHEMISE = 7001;
const PULL = 7002;
const CRAVATE = 7010;
const chemise = p(CHEMISE, "haut", "Chemise Oxford blanche", { subtype: "Chemise", rolePiece: "base", color: "Blanc", hex: "#F5F2EC", niveauFormalite: 3 });
const tshirt = p(7003, "haut", "T-shirt blanc", { subtype: "T-shirt", rolePiece: "base", color: "Blanc", hex: "#F5F2EC" });
const pull = p(PULL, "pull", "Pull col V marine", { subtype: "Pull col V", rolePiece: "base", matiere: "Laine" });
const bas = p(7004, "pantalon", "Pantalon de costume gris", { color: "Gris", hex: "#6E6E6E", niveauFormalite: 4 });
const souliers = p(7005, "chaussures", "Derbies noires", { color: "Noir", hex: "#2A2724", shoeType: "Derbies" as ShoeType, niveauFormalite: 4 });
const cravate = p(CRAVATE, "accessoire", "Cravate en soie bordeaux", { color: "Bordeaux", hex: "#6B1F2A", accessoireType: "Cravate" });
const automne = weatherForDay(12, "Nuageux", "Automne");

const compte = (pool: Item[], occ: OccasionKey, test: (ids: number[]) => boolean, leviers?: LeviersMesure) => {
  let n = 0;
  for (let i = 0; i < 300; i++) if (test(generateOutfitWithFallback(pool, automne, occ, "Présentiel", "Verre", [], "homme", null, leviers).ids)) n++;
  return n;
};

describe("R-S39 — la cravate", () => {
  it("se reconnaît au nom", () => {
    expect(detectAccessoireType("Cravate en soie marine")).toBe("Cravate");
    expect(detectAccessoireType("Nœud papillon noir")).toBe("Cravate");
    expect(detectAccessoireType("Noeud-papillon velours")).toBe("Cravate");
    expect(detectAccessoireType("Écharpe en laine")).toBe("Écharpe");
  });

  const avecChemise = [chemise, bas, souliers, cravate];
  it("accompagne une chemise dans une tenue habillée", () => {
    for (const occ of ["travail_formel", "evenement_perso"] as OccasionKey[])
      expect(compte(avecChemise, occ, (ids) => ids.includes(CRAVATE))).toBeGreaterThan(60);
  });
  it("jamais sans chemise, jamais au quotidien, jamais sans la règle", () => {
    expect(compte([tshirt, bas, souliers, cravate], "travail_formel", (ids) => ids.includes(CRAVATE))).toBe(0);
    expect(compte(avecChemise, "quotidien", (ids) => ids.includes(CRAVATE))).toBe(0);
    expect(compte(avecChemise, "travail_formel", (ids) => ids.includes(CRAVATE), { sansCravate: true })).toBe(0);
  });
});

describe("R-S38 — un pull sur la chemise", () => {
  const pool = [chemise, pull, bas, souliers];
  const lesDeux = (ids: number[]) => ids.includes(CHEMISE) && ids.includes(PULL);
  it("au bureau aussi, ce que la règle d'avant interdisait", () => {
    expect(compte(pool, "travail_formel", lesDeux)).toBeGreaterThan(120);
    expect(compte(pool, "travail_formel", lesDeux, { sansPullSurChemise: true })).toBe(0);
  });
  // Mesuré sur les tenues qui portent la chemise : à 12°, le pull seul est aussi le haut principal d'une tenue sur deux, hors sujet ici.
  it("plus souvent au quotidien qu'avant : 60 % des tenues à chemise au lieu de 35 %", () => {
    const part = (leviers?: LeviersMesure) => {
      let chemises = 0, avecPull = 0;
      for (let i = 0; i < 600; i++) {
        const { ids } = generateOutfitWithFallback(pool, automne, "quotidien", "Présentiel", "Verre", [], "homme", null, leviers);
        if (ids.includes(CHEMISE)) { chemises++; if (ids.includes(PULL)) avecPull++; }
      }
      return avecPull / chemises;
    };
    expect(part()).toBeGreaterThan(0.5);
    expect(part({ sansPullSurChemise: true })).toBeLessThan(0.45);
  });
});

// Trois couches (09/12/2026, demandé : « une chemise sous un pull et au-dessus une veste et au-dessus un manteau »).
describe("R-S38 — chemise, pull, veste", () => {
  const VESTE = 7020;
  const pool = [chemise, pull, bas, souliers, p(VESTE, "veste", "Blazer marine", { niveauFormalite: 4 })];
  const trio = (ids: number[]) => ids.includes(CHEMISE) && ids.includes(PULL) && ids.includes(VESTE);
  const a = (temp: number, leviers?: LeviersMesure) => {
    const meteo = weatherForDay(temp, "Nuageux", "Automne");
    let n = 0;
    for (let i = 0; i < 300; i++) if (trio(generateOutfitWithFallback(pool, meteo, "travail_formel", "Présentiel", "Verre", [], "homme", null, leviers).ids)) n++;
    return n;
  };
  it("à SEUIL_TROIS_COUCHES et en dessous, le pull se glisse entre la chemise et la veste", () => {
    expect(a(SEUIL_TROIS_COUCHES)).toBeGreaterThan(20);
    expect(a(SEUIL_TROIS_COUCHES, { sansTroisCouches: true })).toBe(0);
  });
  it("au-dessus, la veste seule", () => {
    expect(a(SEUIL_TROIS_COUCHES + 3)).toBe(0);
  });
});
