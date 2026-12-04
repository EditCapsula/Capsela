import { describe, expect, it } from "vitest";
import { conseilsLus, donneesPropres, inviteConseils, type DonneesConseils } from "../../../supabase/functions/_shared/conseilsValise.ts";
import { rappelDeRepli, rappelsDeLaValise } from "../conseilsValise";
import type { Item } from "../types";

// Les conseils d'une valise (04/12/2026) : ce qui part vers le modèle, ce qui en revient, et les faits du rappel.
const D: DonneesConseils = {
  destination: "Lisbonne",
  jours: 6,
  meteo: [{ jour: "2026-12-07", temps: "Pluvieux", tempMin: 12, tempMax: 17, pluie: 70, uv: 2 }],
  pieces: [
    { nom: "Chemise en lin", categorie: "haut", couleur: "Blanc", matiere: "Lin" },
    { nom: "Pantalon large", categorie: "pantalon", couleur: "Beige", matiere: null },
  ],
  looks: 6,
  rappels: ["Risque de pluie jusqu'à 70 % (le lundi 7) : prévois un parapluie ou une veste imperméable."],
};
const note = (texte: string) => ({ note: texte, rappel: "Prends un parapluie : la pluie est probable lundi." });
const LONG =
  "Pour Lisbonne en décembre, la valise mise sur des matières qui respirent et des couches faciles à superposer. La **Chemise en lin** blanche se porte seule les après-midis doux, sur le **Pantalon large** beige qui reste élégant du matin au dîner. La palette claire s'accorde d'un jour à l'autre et chaque pièce sert plusieurs tenues.";

describe("conseils de la valise — le contrôle", () => {
  it("accepte une note qui ne cite que des pièces de la valise", () => {
    expect(conseilsLus(note(LONG), D)).toEqual({ note: LONG, rappel: "Prends un parapluie : la pluie est probable lundi." });
  });
  it("refuse une pièce qui n'est pas dans la valise, un mot interdit, une note trop courte", () => {
    expect(conseilsLus(note(LONG.replace("**Pantalon large**", "**Blazer noir**")), D)).toBeNull();
    expect(conseilsLus(note(LONG + " Une coupe qui sait cacher les hanches."), D)).toBeNull();
    expect(conseilsLus(note("Trop court."), D)).toBeNull();
  });
  it("pas de rappel sans fait à rappeler", () => {
    expect(conseilsLus(note(LONG), { ...D, rappels: [] })?.rappel).toBeNull();
  });
  it("les données sont bornées et nettoyées ; sans pièce, rien ne part", () => {
    const d = donneesPropres({ ...D, destination: 'Lis"bonne\n' });
    expect(d?.destination).toBe("Lis bonne");
    expect(donneesPropres({ ...D, pieces: [] })).toBeNull();
    expect(inviteConseils(D)).toContain("Chemise en lin (haut, Blanc, Lin)");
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
