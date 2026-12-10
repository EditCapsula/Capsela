import { describe, expect, it } from "vitest";
import { elaguerCartes, recentsDeLaCarte, type TableCartes } from "../recommandationsRecentes";

// La mémoire des cartes de l'accueil (10/12/2026) : chaque carte retrouve ses propres tenues des cinq jours précédents.
describe("mémoire des cartes de l'accueil", () => {
  const table: TableCartes = {
    "2026-12-09": { quotidien: { ids: [1, 2, 3], temp: 8, label: "Nuageux" }, soiree: { ids: [7, 8], temp: 8, label: "Nuageux" } },
    "2026-12-07": { quotidien: { ids: [4, 5], temp: 12, label: "Doux" } },
    "2026-12-01": { quotidien: { ids: [9], temp: 5, label: "Froid" } },
  };

  it("rend les tenues de la même carte, à l'écart de leur jour, dans la fenêtre de cinq jours", () => {
    expect(recentsDeLaCarte(table, "2026-12-10", "quotidien")).toEqual([
      { ecart: 1, ids: [1, 2, 3], temp: 8, label: "Nuageux" },
      { ecart: 3, ids: [4, 5], temp: 12, label: "Doux" },
    ]);
    expect(recentsDeLaCarte(table, "2026-12-10", "soiree")).toEqual([{ ecart: 1, ids: [7, 8], temp: 8, label: "Nuageux" }]);
    expect(recentsDeLaCarte(table, "2026-12-10", "date")).toEqual([]);
  });

  it("élague les jours trop anciens et les entrées illisibles", () => {
    const brut = {
      ...table,
      "2026-10-01": { quotidien: { ids: [1], temp: 1, label: "x" } },
      "pas-une-date": { quotidien: { ids: [1], temp: 1, label: "x" } },
      "2026-12-08": { quotidien: { ids: ["a"], temp: 1, label: "x" } },
    } as unknown as TableCartes;
    const e = elaguerCartes(brut, "2026-12-10");
    expect(Object.keys(e).sort()).toEqual(["2026-12-01", "2026-12-07", "2026-12-09"]);
  });
});
