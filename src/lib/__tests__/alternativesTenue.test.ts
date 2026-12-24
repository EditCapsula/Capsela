import { describe, expect, it } from "vitest";
import { autresIdees, plusDifferente } from "../alternativesTenue";
import { item } from "./fixtures";

/** LES AUTRES TENUES D'UN MOMENT PLANIFIÉ (20/10/2026) : de vraies autres tenues, et la fin dite quand il n'y en a plus. */

const robe = item({ id: 1, category: "robes", name: "Robe midi bordeaux", sous_type: "Robe" });
const robe2 = item({ id: 2, category: "robes", name: "Robe noire", sous_type: "Robe" });
const mocassins = item({ id: 3, category: "chaussures", name: "Mocassins", sous_type: "Mocassins" });
const escarpins = item({ id: 4, category: "chaussures", name: "Escarpins", sous_type: "Escarpins" });
const sac = item({ id: 5, category: "sac", name: "Sac cuir", sous_type: "Sac à main" });
const boucles = item({ id: 6, category: "bijou", name: "Boucles dorées", sous_type: "Boucles d'oreilles" });
const pool = [robe, robe2, mocassins, escarpins, sac, boucles];
const ids = (...p: { id: number }[]) => p.map((x) => x.id);
const suite = (tirages: number[][]) => {
  let i = 0;
  return () => tirages[i++ % tirages.length];
};

describe("autresIdees", () => {
  const actuelle = ids(robe, mocassins, sac);

  it("un accessoire de plus n'est pas une autre idée ; une autre robe l'est", () => {
    const r = autresIdees(suite([ids(robe, mocassins, sac, boucles), ids(robe2, mocassins, sac)]), [actuelle], pool, 3, 10);
    expect(r.idees).toEqual([ids(robe2, mocassins, sac)]);
  });

  it("moins de n idées trouvées : la série est épuisée", () => {
    expect(autresIdees(suite([ids(robe, mocassins, sac, boucles)]), [actuelle], pool, 3, 10)).toEqual({ idees: [], epuise: true });
  });

  it("jamais une idée déjà montrée dans une série précédente", () => {
    const deja = [actuelle, ids(robe2, mocassins, sac)];
    const r = autresIdees(suite([ids(robe2, mocassins, sac), ids(robe2, escarpins, sac, boucles)]), deja, pool, 3, 10);
    expect(r.idees).toEqual([]);
  });
});

describe("plusDifferente (23/12/2026) : « Autre tenue » d'une carte de l'accueil", () => {
  const veste = item({ id: 7, category: "vestes_blazers", name: "Blazer beige", sous_type: "Blazer" });
  const blouson = item({ id: 8, category: "vestes_blazers", name: "Blouson cuir", sous_type: "Blouson" });
  const haut = item({ id: 9, category: "hauts", name: "Chemise blanche", sous_type: "Chemise" });
  const pantalon = item({ id: 10, category: "pantalons", name: "Pantalon noir", sous_type: "Pantalon" });
  const tout = [...pool, veste, blouson, haut, pantalon];
  const courante = ids(robe, veste, mocassins, sac);
  const p = (over: Partial<Parameters<typeof plusDifferente>[1]> = {}) => ({ courante, aLecran: [courante], vues: new Set<string>(), pool: tout, ...over });

  it("la même robe avec une autre veste et plus d'accessoires n'est jamais une autre tenue", () => {
    expect(plusDifferente([ids(robe, blouson, mocassins, sac, boucles)], p())).toBeNull();
  });
  it("entre deux socles nouveaux, celui qui change aussi les chaussures, même moins garni", () => {
    const r = plusDifferente([ids(robe2, veste, mocassins, sac, boucles), ids(haut, pantalon, escarpins)], p());
    expect(r).toEqual({ ids: ids(haut, pantalon, escarpins), inedite: true, reprises: 0 });
  });
  it("une tenue jamais vue passe avant une tenue déjà quittée, qui reste possible faute de mieux", () => {
    const vue = ids(haut, pantalon, escarpins);
    const vues = new Set([[haut, pantalon, escarpins].map((x) => x.id).sort((a, b) => a - b).join(",")]);
    expect(plusDifferente([vue, ids(robe2, veste, mocassins)], p({ vues }))?.ids).toEqual(ids(robe2, veste, mocassins));
    expect(plusDifferente([vue], p({ vues }))).toMatchObject({ ids: vue, inedite: false });
  });
  it("une robe déjà vue ne revient pas avec d'autres chaussures tant qu'il reste une autre base", () => {
    const vues = new Set([[robe2, mocassins].map((x) => x.id).sort((a, b) => a - b).join(",")]);
    const r = plusDifferente([ids(robe2, escarpins, sac, boucles), ids(haut, pantalon, mocassins)], p({ vues }));
    expect(r?.ids).toEqual(ids(haut, pantalon, mocassins));
    expect(plusDifferente([ids(robe2, escarpins), ids(robe2, mocassins)], p({ vues }))).toMatchObject({ ids: ids(robe2, escarpins), inedite: false });
  });
  it("une autre carte montre déjà cette robe : une autre silhouette d'abord, la même seulement faute de mieux", () => {
    const aLecran = [courante, ids(robe2, escarpins)];
    expect(plusDifferente([ids(robe2, mocassins, sac, boucles), ids(haut, pantalon, mocassins)], p({ aLecran }))?.ids).toEqual(ids(haut, pantalon, mocassins));
    expect(plusDifferente([ids(robe2, mocassins, sac)], p({ aLecran }))?.ids).toEqual(ids(robe2, mocassins, sac));
    expect(plusDifferente([ids(robe2, escarpins, boucles)], p({ aLecran }))).toBeNull();
  });
  it("premier tirage, rien à quitter : la plus garnie, comme avant", () => {
    expect(plusDifferente([ids(robe, mocassins), ids(robe2, mocassins, sac, boucles)], p({ courante: [], aLecran: [] }))?.ids).toEqual(ids(robe2, mocassins, sac, boucles));
  });
});
