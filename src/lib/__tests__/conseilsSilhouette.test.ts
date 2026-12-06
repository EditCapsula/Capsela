import { describe, expect, it } from "vitest";
import { MORPHOLOGIES } from "../profile";
import { CONSEILS_SILHOUETTE } from "../conseilsSilhouette";
import { MORPHOLOGIES_AVEC_DIRECTION } from "../capsule";
import { ZONES_REQUISES } from "../garmentEffect";

describe("ce que Capsela privilégie et évite, par silhouette", () => {
  it("chaque silhouette a au moins une ligne de chaque côté", () => {
    for (const m of MORPHOLOGIES) {
      expect(CONSEILS_SILHOUETTE[m]?.privilegier.length).toBeGreaterThan(0);
      expect(CONSEILS_SILHOUETTE[m]?.eviter.length).toBeGreaterThan(0);
    }
  });
  it("aucun message morphologique négatif", () => {
    const tout = Object.values(CONSEILS_SILHOUETTE).flatMap((c) => [...c.privilegier, ...c.eviter]).join(" ");
    expect(tout).not.toMatch(/cach|dissimul|camoufl|corrig|défaut|grossi|aminci|flatteu/i);
  });
  it("les règles citées existent dans le moteur", () => {
    // A et V orientent la capsule ; H et X / 8 ont une règle de tenue ; la pomme suit la silhouette ronde.
    expect(MORPHOLOGIES_AVEC_DIRECTION).toEqual(["f_poire", "f_triangle_inverse"]);
    expect(ZONES_REQUISES.f_rectangle).toContain("taille");
    expect(ZONES_REQUISES.f_sablier.length).toBeGreaterThan(0);
  });
});
