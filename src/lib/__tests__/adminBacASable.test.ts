import { describe, expect, it } from "vitest";
import { CATALOG } from "../catalog";
import { phraseEchec, relachements, simuler } from "../adminBacASable";

describe("bac à sable des règles (17/12/2026)", () => {
  it("simule une capsule et des tenues distinctes, reproductibles pour une même graine", () => {
    const s = { genre: "femme" as const, style: "minimaliste" as const, occasion: "quotidien" as const, temperature: 12, pluie: false, saison: null };
    const a = simuler(s, CATALOG, { graine: 1, date: new Date(2026, 11, 17) });
    const b = simuler(s, CATALOG, { graine: 1, date: new Date(2026, 11, 17) });
    expect(a.capsule.length).toBeGreaterThan(0);
    expect(a.tenues.length).toBeGreaterThan(0);
    expect(a.tenues.map((t) => t.pieces.map((p) => p.id))).toEqual(b.tenues.map((t) => t.pieces.map((p) => p.id)));
    const cles = a.tenues.map((t) => t.pieces.map((p) => p.id).sort().join(","));
    expect(new Set(cles).size).toBe(cles.length);
    // Chaque pièce d'une tenue vient de la capsule simulée.
    const ids = new Set(a.capsule.map((p) => p.id));
    expect(a.tenues.every((t) => t.pieces.every((p) => ids.has(p.id)))).toBe(true);
  });
  it("dit ce que le moteur a relâché", () => {
    expect(relachements({ formaliteDemandee: 3, formaliteObtenue: 3, occasionRelachee: false })).toEqual([]);
    expect(relachements({ formaliteDemandee: 4, formaliteObtenue: 3, occasionRelachee: true })).toEqual([
      "Formalité abaissée : Habillé demandé, Business casual obtenu.",
      "Occasion élargie : une pièce déclarée pour d'autres occasions a servi.",
    ]);
  });
  it("dit pourquoi aucune tenue", () => {
    expect(phraseEchec("formality_gap")).toMatch(/assez habillées/);
  });
});
