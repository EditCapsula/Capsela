import { describe, expect, it } from "vitest";
import { weatherForDay } from "../capsule";
import { generateOutfitWithFallback, hautBrasNus } from "../logic";
import type { CategoryKey, Item, OccasionKey, ShoeType } from "../types";

// R-S34 (03/12/2026, demandé : « il manque une pièce au-dessus du tee-shirt »). Mesuré dans la MÊME exécution, sur le même pool, avec et
// sans le levier `tshirtSansCouche`.

const p = (id: number, cat: CategoryKey, name: string, over: Partial<Item> = {}): Item =>
  ({ id, name, cat, color: "Noir", hex: "#2A2724", season: "Toutes saisons", worn: null, matiere: "Coton", ...over }) as Item;
const TSHIRT = 5001;
const PULL = 5003;
const POOL: Item[] = [
  p(TSHIRT, "haut", "T-shirt blanc", { color: "Blanc", hex: "#F5F2EC", rolePiece: "base" }),
  p(5002, "jean", "Jean droit noir"),
  p(PULL, "pull", "Pull col V en laine", { color: "Gris", hex: "#8A8580" }),
  p(5004, "manteau", "Manteau long ceinturé"),
  p(5005, "chaussures", "Ballerines noires", { shoeType: "Ballerines" as ShoeType }),
  p(5006, "sac", "Sac porté main", { sacType: "Sac à main" }),
];
const hiver = weatherForDay(5, "Nuageux", "Hiver");
const sansCouche = (occ: OccasionKey, tshirtSansCouche?: boolean) => {
  let n = 0;
  for (let i = 0; i < 200; i++) {
    const { ids } = generateOutfitWithFallback(POOL, hiver, occ, "Présentiel", "Verre", [], "femme", null, tshirtSansCouche ? { tshirtSansCouche } : undefined);
    if (ids.includes(TSHIRT) && !ids.includes(PULL)) n++;
  }
  return n;
};

describe("R-S34 — une couche sur un t-shirt par temps frais", () => {
  it("hautBrasNus : manches saisies, sinon le nom", () => {
    expect(hautBrasNus(p(1, "haut", "T-shirt blanc"))).toBe(true);
    expect(hautBrasNus(p(1, "haut", "T-shirt manches longues"))).toBe(false);
    expect(hautBrasNus(p(1, "haut", "Top", { manches: "courtes" }))).toBe(true);
    expect(hautBrasNus(p(1, "haut", "T-shirt", { manches: "longues" }))).toBe(false);
    expect(hautBrasNus(p(1, "haut", "Chemise blanche"))).toBe(false);
  });

  it("par 5°, jamais un t-shirt seul sous le manteau, même pour un rendez-vous ; sans la règle, il l'était", () => {
    for (const occ of ["quotidien", "date"] as OccasionKey[]) {
      expect(sansCouche(occ)).toBe(0);
      expect(sansCouche(occ, true)).toBeGreaterThan(0);
    }
  });
});
