import { describe, expect, it } from "vitest";
import { weatherForDay } from "../capsule";
import { blazerEtSweatCompatibles, estSweat, estVesteBlazer, generateOutfitWithFallback } from "../logic";
import type { CategoryKey, Item, OccasionKey, ShoeType } from "../types";

// R-B27 (03/12/2026, signalé sur « Ma sélection du moment » : t-shirt + sweat à capuche + blazer ; demandé : « une veste blazer ne
// s'associe pas à un sweat »). Mesuré dans la MÊME exécution, sur le même pool, avec et sans le levier `blazerAvecSweat`.

const p = (id: number, cat: CategoryKey, name: string, over: Partial<Item> = {}): Item =>
  ({ id, name, cat, color: "Noir", hex: "#2A2724", season: "Toutes saisons", worn: null, matiere: "Coton", ...over }) as Item;
const SWEAT = 6002;
const BLAZER = 6003;
const pool = (sweat: Item): Item[] => [
  p(6001, "haut", "T-shirt blanc", { color: "Blanc", hex: "#F5F2EC", rolePiece: "base" }),
  sweat,
  p(BLAZER, "veste", "Blazer noir"),
  p(6004, "veste", "Veste en jean", { color: "Bleu", hex: "#4A6A8A", matiere: "Denim" }),
  p(6005, "pantalon", "Pantalon à pinces noir"),
  p(6006, "chaussures", "Baskets blanches", { color: "Blanc", hex: "#F5F2EC", shoeType: "Baskets" as ShoeType }),
  p(6007, "sac", "Sac bandoulière noir", { sacType: "Bandoulière" }),
];
const SWEATS = [
  p(SWEAT, "pull", "Sweat à capuche bordeaux", { color: "Bordeaux", hex: "#6B1F2A", rolePiece: "calque" }),
  p(SWEAT, "haut", "Hoodie bordeaux", { color: "Bordeaux", hex: "#6B1F2A", rolePiece: "calque" }),
];
const automne = weatherForDay(12, "Nuageux", "Automne");
const ensemble = (sweat: Item, occ: OccasionKey, blazerAvecSweat?: boolean) => {
  let n = 0;
  for (let i = 0; i < 300; i++) {
    const { ids } = generateOutfitWithFallback(pool(sweat), automne, occ, "Présentiel", "Verre", [], "femme", null, blazerAvecSweat ? { blazerAvecSweat } : undefined);
    if (ids.includes(SWEAT) && ids.includes(BLAZER)) n++;
  }
  return n;
};

describe("R-B27 — pas de blazer avec un sweat", () => {
  it("reconnaît les sweats et les blazers", () => {
    expect(estSweat(p(1, "pull", "Sweat-shirt gris"))).toBe(true);
    expect(estSweat(p(1, "haut", "Top", { subtype: "Hoodie" }))).toBe(true);
    expect(estSweat(p(1, "pull", "Pull à capuche"))).toBe(true);
    expect(estSweat(p(1, "pull", "Pull col V"))).toBe(false);
    expect(estSweat(p(1, "veste", "Veste à capuche"))).toBe(false);
    expect(estVesteBlazer(p(1, "veste", "Blazer croisé"))).toBe(true);
    expect(estVesteBlazer(p(1, "veste", "Veste en jean"))).toBe(false);
    expect(blazerEtSweatCompatibles(p(1, "veste", "Blazer"), [p(2, "pull", "Sweat")])).toBe(false);
    expect(blazerEtSweatCompatibles(p(2, "pull", "Sweat"), [p(1, "veste", "Blazer")])).toBe(false);
    expect(blazerEtSweatCompatibles(p(1, "veste", "Veste en jean"), [p(2, "pull", "Sweat")])).toBe(true);
  });

  it("jamais un blazer avec un sweat, qu'il soit rangé en haut ou en maille", () => {
    for (const sweat of SWEATS) for (const occ of ["quotidien", "travail"] as OccasionKey[]) expect(ensemble(sweat, occ)).toBe(0);
  });

  it("sans la règle, le cas signalé sortait : sweat en haut principal, blazer, t-shirt dessous", () => {
    expect(ensemble(SWEATS[1], "quotidien", true)).toBeGreaterThan(0);
  });
});
