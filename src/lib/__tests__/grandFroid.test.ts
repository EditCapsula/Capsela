import { describe, expect, it } from "vitest";
import { weatherForDay } from "../capsule";
import { estChaussureDeGrandFroid, generateOutfitWithFallback } from "../logic";
import { composeWardrobePool } from "../selectors";
import type { CategoryKey, Item, OccasionKey, ShoeType } from "../types";

// R-S35 et R-S36 (04/12/2026, signalé à 0°, minimale -2° : robe chemise, collants, ballerines ; arbitré : « chaussures fermées » et
// « une maille sur la robe », à 5° et moins). Mesuré dans la MÊME exécution, sur le même dressing et la même capsule, avec et sans le
// levier `sansReglesDeGrandFroid` (et sans la température passée au pool pour le bras d'avant).

const p = (id: number, cat: CategoryKey, name: string, over: Partial<Item> = {}): Item =>
  ({ id, name, cat, color: "Noir", hex: "#1E1E1E", season: "Toutes saisons", worn: null, matiere: "Coton", ...over }) as Item;
const CATS: CategoryKey[] = ["robe", "pull", "chaussures", "sac", "accessoire", "manteau"];
const ROBE = 30;
const BALLERINES = 31;
const DRESSING: Item[] = [
  p(ROBE, "robe", "Robe chemise ceinturée", { manches: "longues" }),
  p(BALLERINES, "chaussures", "Ballerines noires", { shoeType: "Ballerines" as ShoeType }),
  p(32, "sac", "Sac à main noir", { sacType: "Sac à main" }),
  p(33, "accessoire", "Collants opaques", { accessoireType: "Collants" }),
];
const CAPSULE: Item[] = [
  p(5001, "chaussures", "Bottines à talon", { shoeType: "Bottines" as ShoeType }),
  p(5002, "pull", "Cardigan en laine", { color: "Camel", hex: "#B08458", rolePiece: "calque" }),
  p(5003, "pull", "Pull col rond", { color: "Gris", hex: "#8A8580" }),
  p(5004, "manteau", "Manteau long ceinturé"),
];
const froid = weatherForDay(0, "Nuageux", "Hiver");
const mesurer = (occ: OccasionKey, avant: boolean) => {
  const pool = composeWardrobePool(DRESSING, CAPSULE, CATS, { completerPourOccasion: occ, saison: froid, exclureHorsOccasion: true, pieceAdaptee: true, genre: "femme", temperature: avant ? null : froid.temp });
  let chaudes = 0, robes = 0, robesAvecMaille = 0;
  for (let i = 0; i < 150; i++) {
    const { ids } = generateOutfitWithFallback(pool, froid, occ, "Présentiel", "Verre", [], "femme", null, avant ? { sansReglesDeGrandFroid: true } : undefined);
    const pieces = ids.map((id) => pool.find((x) => x.id === id)!).filter(Boolean);
    if (pieces.some(estChaussureDeGrandFroid)) chaudes++;
    if (ids.includes(ROBE)) {
      robes++;
      if (pieces.some((x) => x.cat === "pull")) robesAvecMaille++;
    }
  }
  return { chaudes, robes, robesAvecMaille };
};

describe("par grand froid, une tenue chaude", () => {
  it("le cas signalé : des bottines et une maille sur la robe ; avant, des ballerines et la robe seule", () => {
    const apres = mesurer("quotidien", false);
    expect(apres.robes).toBeGreaterThan(0);
    expect(apres.chaudes).toBe(150);
    expect(apres.robesAvecMaille).toBe(apres.robes);
    const avant = mesurer("quotidien", true);
    expect(avant.chaudes).toBe(0);
    expect(avant.robesAvecMaille).toBeLessThan(avant.robes);
  });

  it("en Voyage par grand froid, des chaussures fermées : bottines ou baskets (relevé le 04/12/2026, baskets admises le 06/12/2026)", () => {
    const pool = [...CAPSULE, p(5005, "chaussures", "Baskets blanches", { shoeType: "Baskets" as ShoeType }), p(5006, "pantalon", "Pantalon chino"), p(5007, "haut", "T-shirt", { rolePiece: "base" })];
    for (let i = 0; i < 60; i++) {
      const r = generateOutfitWithFallback(pool, froid, "voyage", "Présentiel", "Verre", [], "homme", null);
      expect(r.ids.some((id) => id === 5001 || id === 5005)).toBe(true);
      expect(r.missingCats).not.toContain("chaussures");
    }
  });

  it("chaussures de grand froid : bottines, bottes et baskets ; ni ballerines, ni mocassins, ni sandales (06/12/2026)", () => {
    const c = (shoeType: string) => estChaussureDeGrandFroid({ cat: "chaussures", shoeType: shoeType as ShoeType, name: "" });
    expect(["Bottines", "Bottes", "Baskets"].map(c)).toEqual([true, true, true]);
    expect(["Ballerines", "Mocassins", "Sandales", "Escarpins"].map(c)).toEqual([false, false, false, false]);
  });

  it("au-dessus de 5°, rien ne change", () => {
    const doux = weatherForDay(9, "Nuageux", "Hiver");
    const pool = composeWardrobePool(DRESSING, CAPSULE, CATS, { completerPourOccasion: "quotidien", saison: doux, exclureHorsOccasion: true, pieceAdaptee: true, genre: "femme", temperature: doux.temp });
    expect(pool.some((x) => x.id === BALLERINES)).toBe(true);
    expect(pool.some((x) => x.id === 5001)).toBe(false);
  });
});
