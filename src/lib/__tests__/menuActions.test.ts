import { describe, expect, it } from "vitest";
import { masquerMenuActions, menuActionsMasque, menuActionsVisible } from "../menuActions";

describe("menu d'actions flottant", () => {
  it("vit partout où est la barre du bas (04/12/2026), sur l'accueil de Planifier et la valise composée ; jamais sur un parcours ni avant le compte", () => {
    // Planifier et la valise (06/12/2026) : l'écran le porte, et ses étapes le masquent (masquerMenuActions).
    for (const screen of ["home", "wardrobe", "capsule", "history", "tenues", "planifier", "valise", "opinionShare", "piece", "createLook"] as const)
      expect(menuActionsVisible({ screen, masque: false, clavier: false })).toBe(true);
    for (const screen of ["add", "importerTenue", "premium", "profileSetup", "welcome", "login"] as const)
      expect(menuActionsVisible({ screen, masque: false, clavier: false })).toBe(false);
  });
  it("s'efface avec le clavier, ou quand un écran le masque", () => {
    expect(menuActionsVisible({ screen: "home", masque: false, clavier: true })).toBe(false);
    expect(menuActionsVisible({ screen: "home", masque: true, clavier: false })).toBe(false);
  });
  it("un masque posé puis retiré rend le menu", () => {
    masquerMenuActions("selection", true);
    expect(menuActionsMasque()).toBe(true);
    masquerMenuActions("selection", false);
    expect(menuActionsMasque()).toBe(false);
  });
});
