import { describe, expect, it } from "vitest";
import { weatherForDay } from "../capsule";
import { applySportCocooningFilter, generateOutfitWithFallback } from "../logic";
import type { AccessoireType, CategoryKey, Item, OccasionKey, ShoeType } from "../types";

// R-B25 (03/12/2026, demandé : « pas de casquette pour un look travail »).

const p = (id: number, cat: CategoryKey, name: string, over: Partial<Item> = {}): Item =>
  ({ id, name, cat, color: "Noir", hex: "#2A2724", season: "Toutes saisons", worn: null, matiere: "Coton", ...over }) as Item;
const CASQUETTE = 4001;
const casquette = p(CASQUETTE, "accessoire", "Casquette en laine", { accessoireType: "Casquette" as AccessoireType, color: "Bordeaux", hex: "#6B1F2A" });
const casquetteSansType = p(4002, "accessoire", "Casquette bordeaux");
const POOL: Item[] = [
  p(4010, "haut", "Chemise blanche", { color: "Blanc", hex: "#F5F2EC" }),
  p(4011, "pantalon", "Pantalon droit"),
  p(4012, "chaussures", "Ballerines noires", { shoeType: "Ballerines" as ShoeType }),
  p(4013, "sac", "Sac porté main", { sacType: "Sac à main" }),
  casquette,
];
const hiver = weatherForDay(6, "Nuageux", "Hiver");
const taux = (occ: OccasionKey, workMode: "Présentiel" | "Télétravail" = "Présentiel") => {
  let n = 0;
  for (let i = 0; i < 300; i++) if (generateOutfitWithFallback(POOL, hiver, occ, workMode, "Verre", [], "femme", null).ids.includes(CASQUETTE)) n++;
  return n;
};

describe("R-B25 — pas de casquette pour le travail", () => {
  it("le filtre écarte la casquette en Travail, typée ou reconnue au nom", () => {
    expect(applySportCocooningFilter([casquette, casquetteSansType], "travail_formel")).toEqual([]);
    expect(applySportCocooningFilter([casquette], "quotidien")).toEqual([casquette]);
  });

  it("jamais dans une tenue Travail, présentiel comme télétravail", () => {
    expect(taux("travail_formel")).toBe(0);
    expect(taux("travail_formel", "Télétravail")).toBe(0);
  });
});
