import { describe, expect, it } from "vitest";
import { SEUIL_TIRAGE, hauteurTiree, tirageSuffisant } from "../tirerPourRecharger";

describe("tirer pour recharger", () => {
  it("rien vers le haut, la moitié du geste vers le bas, plafonné", () => {
    expect(hauteurTiree(-30)).toBe(0);
    expect(hauteurTiree(0)).toBe(0);
    expect(hauteurTiree(60)).toBe(30);
    expect(hauteurTiree(1000)).toBe(SEUIL_TIRAGE * 1.5);
  });
  it("recharge au-delà du seuil seulement", () => {
    expect(tirageSuffisant(hauteurTiree(SEUIL_TIRAGE * 2 - 2))).toBe(false);
    expect(tirageSuffisant(hauteurTiree(SEUIL_TIRAGE * 2))).toBe(true);
  });
});
