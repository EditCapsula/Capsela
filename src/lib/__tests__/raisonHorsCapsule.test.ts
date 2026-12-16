import { describe, expect, it } from "vitest";
import { CATALOG, type CatalogItem } from "../catalog";
import { computeDefaultCapsule, raisonHorsCapsule, representativeWeatherFor } from "../capsule";
import { expliquerPiece, phraseRaison } from "../adminPartenaires";
import { EMPTY_PROFILE } from "../profile";
import type { CapsuleSeason } from "../types";

// Pourquoi une pièce n'entre pas dans une capsule de référence (12/12/2026, capsule.ts) : la raison suit le calcul de la capsule.

const femme = (style: string) => ({ ...EMPTY_PROFILE, gender: "femme" as const, styles: [style] });
const piece = (over: Partial<CatalogItem>): CatalogItem =>
  ({ id: 999001, name: "Pantalon large fluide", cat: "pantalon", color: "Bordeaux", hex: "#6E3B3A", season: "Automne / Hiver", worn: null, genre: "femme", styleTags: ["Romantique"], ...over }) as CatalogItem;

describe("raisonHorsCapsule", () => {
  it("cohérente avec la capsule : « dans la capsule » si et seulement si elle y est", () => {
    const saisons: CapsuleSeason[] = ["Printemps", "Hiver"];
    for (const saison of saisons) {
      const capsule = computeDefaultCapsule(femme("casual_chic"), representativeWeatherFor(saison), [], saison, CATALOG);
      for (const it of CATALOG.slice(0, 40)) {
        const r = raisonHorsCapsule(it, femme("casual_chic"), saison, CATALOG);
        expect(r.type === "dans_la_capsule").toBe(capsule.some((c) => c.id === it.id));
      }
    }
  });
  it("hors saison : une pièce d'automne-hiver dans la capsule d'été", () => {
    const p = piece({});
    expect(raisonHorsCapsule(p, femme("romantique"), "Été", [...CATALOG, p]).type).toBe("saison");
  });
  it("la météo : une pièce bornée à 10° dans la capsule de printemps (14°)", () => {
    const p = piece({ season: "Printemps / Été", meteoMaxTemp: 10 });
    const r = raisonHorsCapsule(p, femme("romantique"), "Printemps", [...CATALOG, p]);
    expect(r.type).toBe("temperature");
  });
});

describe("expliquerPiece et phraseRaison", () => {
  it("ne détaille que les styles déclarés ; les autres sont listés à part", () => {
    const p = piece({});
    const e = expliquerPiece(p, [...CATALOG, p]);
    expect(new Set(e.lignes.map((l) => l.libelle))).toEqual(new Set(["Romantique"]));
    expect(e.lignes).toHaveLength(4);
    expect(e.stylesNonDeclares.length).toBeGreaterThan(0);
  });
  it("une phrase par raison", () => {
    expect(phraseRaison({ type: "saison", attendue: "Printemps / Été" })).toMatch(/printemps-été/);
    expect(phraseRaison({ type: "temperature", temperature: 7, max: 17 })).toBe("Météo : la saison est comptée à 7°, la pièce est bornée jusqu'à 17°.");
    expect(phraseRaison({ type: "battue", famille: "bas", retenues: [piece({ name: "Jean droit" })] })).toBe("Battue dans sa famille (bas) par : Jean droit.");
  });
});
