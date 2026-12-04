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
      { cle: "2026-12-04", label: "Pluvieux", tempMin: 4, tempMax: 8, pluie: null, uv: null },
      { cle: "2026-12-05", label: "Ensoleillé", tempMin: 2, tempMax: 6, pluie: null, uv: null },
    ]);
  });
  it("ni hier, ni au-delà du nombre demandé", () => {
    expect(joursPrevision(prevision, "2026-12-05").map((j) => j.cle)).toEqual(["2026-12-05"]);
    expect(joursPrevision(prevision, "2026-12-04", 1)).toHaveLength(1);
  });
});

describe("le risque de pluie et l'UV (04/12/2026)", () => {
  it("joints au jour quand le service les donne, null sinon", async () => {
    const { lireJoursPrevision } = await import("../weather");
    const jours = lireJoursPrevision([{ date: "2026-12-04", pluie: 70, uv: 2 }, { date: "mauvaise", pluie: 1, uv: 1 }, { date: "2026-12-05", pluie: null }]);
    expect(jours).toEqual([
      { cle: "2026-12-04", pluie: 70, uv: 2 },
      { cle: "2026-12-05", pluie: null, uv: null },
    ]);
    expect(lireJoursPrevision(undefined)).toBeUndefined();
    const avec = joursPrevision({ ...prevision, jours }, "2026-12-04");
    expect(avec[0]).toMatchObject({ pluie: 70, uv: 2 });
    expect(avec[1]).toMatchObject({ pluie: null, uv: null });
  });
});
