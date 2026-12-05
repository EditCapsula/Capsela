import { describe, expect, it } from "vitest";
import { conseilsLus, donneesPropres, inviteConseils, type DonneesConseils } from "../../../supabase/functions/_shared/conseilsValise.ts";
import { periodeEnClair, rappelDeRepli, rappelsDeLaValise } from "../conseilsValise";
import type { Item } from "../types";

// Les conseils d'une valise (04/12/2026) : ce qui part vers le modèle, ce qui en revient, et les faits du rappel.
const D: DonneesConseils = {
  destination: "Lisbonne",
  periode: "du 7 au 12 décembre",
  jours: 6,
  meteo: [{ jour: "2026-12-07", temps: "Pluvieux", tempMin: 12, tempMax: 17, pluie: 70, uv: 2 }],
  pieces: [
    { nom: "Chemise en lin", categorie: "haut", couleur: "Blanc", matiere: "Lin" },
    { nom: "Pantalon large", categorie: "pantalon", couleur: "Beige", matiere: null },
  ],
  looks: 6,
  rappels: ["Risque de pluie jusqu'à 70 % (le lundi 7) : prévois un parapluie ou une veste imperméable."],
};
// « L'esprit du séjour » (05/12/2026) : un titre en deux temps et trois conseils d'une phrase.
const ESPRIT = {
  titre: "Lisbonne,",
  titreSuite: "entre deux averses.",
  douceur: "La **Chemise en lin** se superpose sous une maille fine pour les matinées fraîches et les soirées sur les quais.",
  pas: "Des chaussures fermées à semelle souple affrontent les pavés mouillés de lundi sans sacrifier le confort de marche.",
  associer: "Le blanc et le beige du **Pantalon large** se répondent d'une tenue à l'autre, du matin jusqu'au dîner.",
};

describe("conseils de la valise — le contrôle", () => {
  it("accepte un esprit du séjour qui ne cite que des pièces de la valise", () => {
    expect(conseilsLus(ESPRIT, D)).toEqual(ESPRIT);
  });
  it("refuse une pièce absente, un mot interdit, un conseil trop court ou trop long, un titre trop long", () => {
    expect(conseilsLus({ ...ESPRIT, associer: ESPRIT.associer.replace("**Pantalon large**", "**Blazer noir**") }, D)).toBeNull();
    expect(conseilsLus({ ...ESPRIT, douceur: ESPRIT.douceur + " Une coupe qui sait cacher les hanches." }, D)).toBeNull();
    expect(conseilsLus({ ...ESPRIT, pas: "Trop court." }, D)).toBeNull();
    expect(conseilsLus({ ...ESPRIT, pas: (ESPRIT.pas + " ").repeat(3) }, D)).toBeNull();
    expect(conseilsLus({ ...ESPRIT, titre: "Un titre beaucoup trop long pour tenir en tête" }, D)).toBeNull();
    expect(conseilsLus({ ...ESPRIT, titre: "**Chemise en lin**" }, D)).toBeNull();
  });
  it("l'ancienne forme (une note d'un bloc) ne passe pas", () => {
    expect(conseilsLus({ note: "Une note d'avant.", rappel: null }, D)).toBeNull();
  });
  it("les données sont bornées et nettoyées ; sans pièce, rien ne part", () => {
    const d = donneesPropres({ ...D, destination: 'Lis"bonne\n' });
    expect(d?.destination).toBe("Lis bonne");
    expect(d?.periode).toBe("du 7 au 12 décembre");
    expect(donneesPropres({ ...D, pieces: [] })).toBeNull();
    expect(inviteConseils(D)).toContain("Chemise en lin (haut, Blanc, Lin)");
    expect(inviteConseils(D)).toContain("Période : du 7 au 12 décembre.");
  });
});

describe("conseils de la valise — la période en clair", () => {
  it("un mois, deux mois, un jour, aucun", () => {
    expect(periodeEnClair(["2026-12-14", "2026-12-15", "2026-12-20"])).toBe("du 14 au 20 décembre");
    expect(periodeEnClair(["2026-12-28", "2027-01-03"])).toBe("du 28 décembre au 3 janvier");
    expect(periodeEnClair(["2026-12-14"])).toBe("le 14 décembre");
    expect(periodeEnClair([])).toBe("");
  });
});

describe("conseils de la valise — les faits du rappel", () => {
  const chaussures = [{ id: 1, cat: "chaussures" }, { id: 2, cat: "chaussures" }, { id: 3, cat: "haut" }] as Item[];
  it("pluie, soleil, tenues et lavage, chaussures — seulement ce que la valise dit", () => {
    const faits = rappelsDeLaValise(
      {
        meteos: [
          { jour: "2026-12-07", temp: 15, label: "Pluvieux", prevue: true, pluie: 70, uv: 2 },
          { jour: "2026-12-08", temp: 18, label: "Ensoleillé", prevue: true, pluie: 10, uv: 7 },
        ],
        looks: [{ ids: [1], situations: [0], elargie: false }, { ids: [2], situations: [1], elargie: false }],
        lavage: true,
      },
      chaussures,
      2
    );
    expect(faits).toEqual([
      "Risque de pluie jusqu'à 70 % (le lundi 7) : prévois un parapluie ou une veste imperméable.",
      "Indice UV jusqu'à 7 : lunettes de soleil et protection solaire.",
      "2 tenues pour 2 jours, avec la possibilité de laver sur place.",
      "2 paires de chaussures dans la valise.",
    ]);
    expect(rappelDeRepli([])).toBeNull();
  });
  it("sans pluie ni soleil fort, ni parapluie ni lunettes", () => {
    const faits = rappelsDeLaValise({ meteos: [{ jour: "2026-12-07", temp: 10, label: "Nuageux", prevue: true, pluie: 20, uv: 1 }], looks: [], lavage: undefined }, [], 1);
    expect(faits).toEqual([]);
  });
});
