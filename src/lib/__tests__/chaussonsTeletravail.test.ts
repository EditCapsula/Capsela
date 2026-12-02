import { describe, expect, it } from "vitest";
import { declaredOccasionOk, generateOutfit } from "../logic";
import { at, item } from "./fixtures";

/**
 * 02/12/2026 (signalé : « pourquoi j'ai bien les chaussons dans cocooning et pas dans télétravail ? ») : des chaussons qui ne déclarent
 * que « Cocooning » restent éligibles pour le travail — donc en télétravail —, jamais au bureau (R-B13).
 */
const T = "Automne, Hiver";
const chaussons = item({ id: 1, category: "chaussures", name: "Chaussons en laine", sous_type: "Chaussures d'intérieur", couleur_dominante: "Beige", saison_capsule: T, occasions: "cocooning" });
const haut = item({ id: 2, category: "hauts", name: "T-shirt blanc", sous_type: "T-shirt", couleur_dominante: "Blanc", saison_capsule: T, niveau_formalite: "decontracte" });
const bas = item({ id: 3, category: "pantalon", name: "Pantalon large noir", sous_type: "Pantalon", couleur_dominante: "Noir", saison_capsule: T, niveau_formalite: "decontracte" });
const mocassins = item({ id: 4, category: "chaussures", name: "Mocassins noirs", sous_type: "Mocassins", couleur_dominante: "Noir", saison_capsule: T });

describe("des chaussons en télétravail", () => {
  it("des chaussons qui ne déclarent que Cocooning passent le filtre des occasions déclarées pour le travail", () => {
    expect(chaussons.shoeType).toBe("Chaussures d'intérieur");
    expect(chaussons.occasion).toEqual(["cocooning"]);
    expect(declaredOccasionOk(chaussons, "travail_formel")).toBe(true);
    expect(declaredOccasionOk(chaussons, "soiree")).toBe(false);
  });
  it("en télétravail, les chaussons sont tirés ; au bureau, jamais", () => {
    const pool = [chaussons, haut, bas, mocassins];
    const tirer = (mode: "Télétravail" | "Présentiel") =>
      Array.from({ length: 60 }, () => generateOutfit(pool, at(12), "travail_formel", mode, "Verre", [], "femme").ids);
    expect(tirer("Télétravail").every((ids) => ids.includes(chaussons.id))).toBe(true);
    expect(tirer("Présentiel").some((ids) => ids.includes(chaussons.id))).toBe(false);
  });
});
