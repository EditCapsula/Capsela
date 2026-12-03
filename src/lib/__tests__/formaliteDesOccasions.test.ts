import { describe, expect, it } from "vitest";
import { formaliteDesOccasions, formalityOf } from "../attributes";
import type { CategoryKey, Item, OccasionKey, ShoeType } from "../types";

// 03/12/2026, demandé : « associe les niveaux de formalité aux pièces du dressing selon les occasions choisies » ; arbitré : « Mixte → 2 »
// et « le plus haut des deux » (nom ou occasions).

const piece = (name: string, cat: CategoryKey, occasion?: OccasionKey[], over: Partial<Item> = {}): Item =>
  ({ id: 7, name, cat, color: "Noir", hex: "#2A2724", season: "Toutes saisons", worn: null, occasion, ...over }) as Item;

describe("formaliteDesOccasions", () => {
  it("toutes habillées : la moins habillée d'entre elles", () => {
    expect(formaliteDesOccasions(["soiree"])).toBe(3);
    expect(formaliteDesOccasions(["travail_formel", "evenement_perso"])).toBe(3);
    expect(formaliteDesOccasions(["evenement_perso"])).toBe(4);
  });
  it("habillées et décontractées mêlées : 2", () => {
    expect(formaliteDesOccasions(["quotidien", "soiree"])).toBe(2);
    expect(formaliteDesOccasions(["sport", "travail_formel"])).toBe(2);
  });
  it("toutes décontractées : 1, 0 pour le Sport seul", () => {
    expect(formaliteDesOccasions(["quotidien", "voyage"])).toBe(1);
    expect(formaliteDesOccasions(["sport", "quotidien"])).toBe(1);
    expect(formaliteDesOccasions(["sport"])).toBe(0);
  });
  it("aucune occasion connue : null", () => {
    expect(formaliteDesOccasions(undefined)).toBeNull();
    expect(formaliteDesOccasions([])).toBeNull();
    expect(formaliteDesOccasions(["inconnue"])).toBeNull();
  });
});

describe("formalityOf d'une pièce du dressing", () => {
  it("sans occasion, le nom seul, comme avant", () => {
    expect(formalityOf(piece("Robe bordeaux", "robe"))).toBe(1);
    expect(formalityOf(piece("Blazer noir", "veste"))).toBe(3);
  });
  it("les occasions donnent le niveau quand le nom n'en dit rien", () => {
    expect(formalityOf(piece("Robe bordeaux", "robe", ["soiree"]))).toBe(3);
    expect(formalityOf(piece("Robe bordeaux", "robe", ["quotidien", "soiree"]))).toBe(2);
    expect(formalityOf(piece("Jean droit", "jean", ["quotidien"]))).toBe(1);
  });
  it("le plus haut des deux, et les baskets ou le sport restent à 0", () => {
    expect(formalityOf(piece("Robe en soie", "robe", ["quotidien", "soiree"]))).toBe(4);
    expect(formalityOf(piece("Chemise blanche", "haut", ["quotidien"]))).toBe(3);
    expect(formalityOf(piece("Escarpins", "chaussures", ["evenement_perso"], { shoeType: "Escarpins" as ShoeType }))).toBe(4);
    expect(formalityOf(piece("Baskets blanches", "chaussures", ["soiree"], { shoeType: "Baskets" as ShoeType }))).toBe(0);
  });
  it("un niveau saisi passe avant, et le catalogue garde le sien", () => {
    expect(formalityOf(piece("Robe bordeaux", "robe", ["soiree"], { niveauFormalite: 1 }))).toBe(1);
    expect(formalityOf(piece("Robe bordeaux", "robe", ["soiree"], { id: 100123 }))).toBe(1);
  });
});
