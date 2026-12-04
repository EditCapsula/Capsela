import { describe, expect, it } from "vitest";
import { etapeDuChamp, pointuresFor } from "../profile";

describe("la pointure en liste (04/12/2026)", () => {
  it("une liste par genre, les deux sans genre", () => {
    expect(pointuresFor("femme", null)[0]).toBe("35");
    expect(pointuresFor("homme", null).at(-1)).toBe("47");
    expect(pointuresFor(null, null)).toContain("35");
    expect(pointuresFor(null, null)).toContain("47");
  });
  it("une pointure déjà saisie hors de la liste y est ajoutée, à sa place", () => {
    expect(pointuresFor("femme", "34")[0]).toBe("34");
    expect(pointuresFor("femme", "39")).toEqual(pointuresFor("femme", null));
  });
});

describe("les étapes manquantes à la suite (04/12/2026)", () => {
  it("chaque information du profil a son étape ; le genre se choisit dans le profil", () => {
    expect(etapeDuChamp("genre")).toBeNull();
    expect(etapeDuChamp("coupes")).toBe("coupes");
    expect(etapeDuChamp("palette")).toBe("pal_couleurs");
    expect(etapeDuChamp("tailles")).toBe("taille");
  });
});
