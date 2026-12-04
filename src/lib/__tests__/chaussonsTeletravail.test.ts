import { describe, expect, it } from "vitest";
import { weatherForDay } from "../capsule";
import { generateOutfitWithFallback } from "../logic";
import { composeWardrobePool } from "../selectors";
import type { CategoryKey, Item, OccasionKey, ShoeType, WorkMode } from "../types";

// Des chaussons en télétravail (04/12/2026, signalé : « pourquoi je n'ai pas de chaussures proposées d'office ? », Travail ·
// Télétravail, 5°, la tenue « à compléter », deux paires de chaussons de la capsule en simple suggestion). Mesuré dans la MÊME
// exécution, sur le même dressing et la même capsule, avec et sans le mode de travail passé au pool.

const p = (id: number, cat: CategoryKey, name: string, over: Partial<Item> = {}): Item =>
  ({ id, name, cat, color: "Marron", hex: "#5A3A28", season: "Toutes saisons", worn: null, matiere: "Coton", ...over }) as Item;
const CATS: CategoryKey[] = ["haut", "pantalon", "pull", "chaussures", "sac"];
// Le dressing : des chaussures de ville, adaptées au travail.
const DRESSING: Item[] = [
  p(20, "haut", "Chemise à col V", { color: "Violet", hex: "#5B2A6E" }),
  p(21, "pantalon", "Pantalon droit velours côtelé"),
  p(22, "chaussures", "Mocassins noirs", { shoeType: "Mocassins" as ShoeType, color: "Noir", hex: "#1E1E1E" }),
  p(23, "chaussures", "Bottines noires", { shoeType: "Bottines" as ShoeType, color: "Noir", hex: "#1E1E1E" }),
];
// La capsule : des chaussons déclarés pour le seul Cocooning.
const CHAUSSONS = 5001;
const CAPSULE: Item[] = [
  p(CHAUSSONS, "chaussures", "Chaussures d'intérieur", { shoeType: "Chaussures d'intérieur" as ShoeType, occasion: ["cocooning"], color: "Gris", hex: "#B8B4AE" }),
  p(5002, "chaussures", "Escarpins", { shoeType: "Escarpins" as ShoeType, occasion: ["soiree"] }),
];
const meteo = weatherForDay(5, "Nuageux", "Hiver");
const tenues = (occ: OccasionKey, workMode: WorkMode, avecMode: boolean) => {
  const pool = composeWardrobePool(DRESSING, CAPSULE, CATS, { completerPourOccasion: occ, saison: meteo, exclureHorsOccasion: true, pieceAdaptee: true, genre: "femme", workMode: avecMode ? workMode : null });
  let avecChaussures = 0;
  for (let i = 0; i < 100; i++) {
    const { ids } = generateOutfitWithFallback(pool, meteo, occ, workMode, "Verre", [], "femme", null);
    if (ids.some((id) => pool.find((x) => x.id === id)?.cat === "chaussures")) avecChaussures++;
  }
  return { pool, avecChaussures };
};

describe("des chaussons proposés d'office à la maison", () => {
  it("le cas signalé : en télétravail, les chaussons de la capsule entrent au pool et la tenue a ses chaussures ; avant, jamais", () => {
    const apres = tenues("travail_formel", "Télétravail", true);
    expect(apres.pool.some((i) => i.id === CHAUSSONS)).toBe(true);
    expect(apres.avecChaussures).toBe(100);
    const avant = tenues("travail_formel", "Télétravail", false);
    expect(avant.pool.some((i) => i.id === CHAUSSONS)).toBe(false);
    expect(avant.avecChaussures).toBe(0);
  });

  it("au bureau, rien ne change : les chaussures du dressing, jamais les chaussons", () => {
    const bureau = tenues("travail_formel", "Présentiel", true);
    expect(bureau.pool.some((i) => i.id === CHAUSSONS)).toBe(false);
    expect(bureau.avecChaussures).toBe(100);
  });
});
