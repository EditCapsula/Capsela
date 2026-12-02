import { describe, expect, it } from "vitest";
import { generateOutfit } from "../logic";
import { at, item } from "./fixtures";

/**
 * 02/12/2026 (demandé à propos de la robe noire à bretelles, passée au printemps et à l'été : « au printemps on met une veste dessus ») :
 * par temps frais (SEUIL_SOIREE_FRAICHE, 21° et moins), une robe qui laisse les bras nus part avec sa veste. Mesuré avant / après dans
 * la même exécution (levier robeBrasNusSansVeste), sur le même pool ; une robe à manches longues garde la règle d'avant.
 */
const S = "Printemps, Été";
const robeBretelles = item({ id: 1, category: "robes", name: "Robe noire", sous_type: "Robe à bretelles", couleur_dominante: "Noir", saison_capsule: S, manches: "sans" });
const robeLongues = item({ id: 2, category: "robes", name: "Robe midi noire", sous_type: "Robe droite", couleur_dominante: "Noir", saison_capsule: S, manches: "longues" });
const veste = item({ id: 3, category: "veste", name: "Veste en lin écrue", sous_type: "Veste légère", couleur_dominante: "Écru", saison_capsule: S });
const chaussures = item({ id: 4, category: "chaussures", name: "Ballerines noires", sous_type: "Ballerines", couleur_dominante: "Noir", saison_capsule: S });

const tirages = (robe: typeof robeBretelles, leviers?: { robeBrasNusSansVeste?: boolean }) =>
  Array.from({ length: 200 }, () => generateOutfit([robe, veste, chaussures], at(16), "quotidien", "Présentiel", "Verre", [], "femme", undefined, undefined, undefined, leviers as never).ids);

describe("une robe bras nus par temps frais part avec sa veste", () => {
  it("avant / après, même pool, 200 tirages à 16°", () => {
    const avec = (l: number[][]) => l.filter((ids) => ids.includes(robeBretelles.id) && ids.includes(veste.id)).length;
    const avant = avec(tirages(robeBretelles, { robeBrasNusSansVeste: true }));
    const apres = avec(tirages(robeBretelles));
    expect(avant).toBeLessThan(200);
    expect(apres).toBe(200);
  });
  it("une robe à manches longues : la veste reste un tirage, jamais imposée", () => {
    const l = tirages(robeLongues);
    expect(l.every((ids) => ids.includes(robeLongues.id))).toBe(true);
    expect(l.filter((ids) => ids.includes(veste.id)).length).toBeLessThan(200);
  });
});
