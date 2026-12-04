import { describe, expect, it } from "vitest";
import { joursPrevision, type Prevision } from "../prevision";

// La feuille des prévisions (04/12/2026) : un résumé par jour, rien d'extrapolé.
const jour = (j: number, h: number) => Date.UTC(2026, 11, j, h) / 1000;
const prevision: Prevision = {
  city: "Paris",
  country: "FR",
  timezone: 0,
  slots: [
    { ts: jour(4, 9), temp: 4, label: "Nuageux" },
    { ts: jour(4, 15), temp: 8, label: "Pluvieux" },
    { ts: jour(5, 9), temp: 2, label: "Ensoleillé" },
    { ts: jour(5, 15), temp: 6, label: "Ensoleillé" },
    { ts: jour(6, 3), temp: 1, label: "Nuageux" }, // la nuit seule : hors de la journée, le jour n'est pas rendu
  ],
};

describe("joursPrevision", () => {
  it("un jour par jour couvert, à partir d'aujourd'hui, avec le temps le plus contraignant", () => {
    expect(joursPrevision(prevision, "2026-12-04")).toEqual([
      { cle: "2026-12-04", label: "Pluvieux", tempMin: 4, tempMax: 8 },
      { cle: "2026-12-05", label: "Ensoleillé", tempMin: 2, tempMax: 6 },
    ]);
  });
  it("ni hier, ni au-delà du nombre demandé", () => {
    expect(joursPrevision(prevision, "2026-12-05").map((j) => j.cle)).toEqual(["2026-12-05"]);
    expect(joursPrevision(prevision, "2026-12-04", 1)).toHaveLength(1);
  });
});
