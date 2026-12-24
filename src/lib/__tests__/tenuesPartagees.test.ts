import { describe, expect, it } from "vitest";
import { cleDuContexte, empreinteDuProfil, lirePartageesDepuis, tenuePartagee, villeSimple, type ContextePartage } from "../tenuesPartagees";

const bureau: ContextePartage = { jour: "2026-12-28", occasion: "travail_formel", workMode: "Présentiel", dateContext: "Verre", ville: "Paris" };

describe("la même tenue d'un écran à l'autre (24/12/2026)", () => {
  it("le même jour, la même occasion, la même ville : le même contexte, quelle que soit l'écriture de la ville", () => {
    expect(cleDuContexte({ ...bureau, ville: "paris, France" })).toBe(cleDuContexte(bureau));
    expect(villeSimple("Évry-Courcouronnes, Île-de-France")).toBe("evry-courcouronnes");
    expect(villeSimple("Paris~defaut")).toBe("paris");
  });
  it("un autre jour, une autre ville, le télétravail : un autre contexte", () => {
    for (const autre of [{ jour: "2026-12-29" }, { ville: "Lyon" }, { workMode: "Télétravail" as const }, { occasion: "quotidien" as const }])
      expect(cleDuContexte({ ...bureau, ...autre })).not.toBe(cleDuContexte(bureau));
  });
  it("ce qui ne change pas la tenue ne sépare pas : le type de rendez-vous au travail, le mode de travail au quotidien", () => {
    expect(cleDuContexte({ ...bureau, dateContext: "Dîner" as never })).toBe(cleDuContexte(bureau));
    const q = { ...bureau, occasion: "quotidien" as const };
    expect(cleDuContexte({ ...q, workMode: "Télétravail" })).toBe(cleDuContexte(q));
  });
  it("rendue seulement pour le même profil, si ses pièces existent et si la météo le permet", () => {
    const empreinte = empreinteDuProfil({ gender: "femme", styles: ["b", "a"], morphology: null });
    expect(empreinte).toBe(empreinteDuProfil({ gender: "femme", styles: ["a", "b"], morphology: null }));
    const table = { [cleDuContexte(bureau)]: { ids: [1, 2], empreinte } };
    expect(tenuePartagee(table, bureau, empreinte, () => true)).toEqual([1, 2]);
    expect(tenuePartagee(table, bureau, empreinteDuProfil({ gender: "femme", styles: ["c"], morphology: null }), () => true)).toBeNull();
    expect(tenuePartagee(table, bureau, empreinte, () => false)).toBeNull();
    expect(tenuePartagee(table, { ...bureau, ville: "Lyon" }, empreinte, () => true)).toBeNull();
  });
  it("lecture défensive : jours passés oubliés, contenu illisible ignoré", () => {
    const brut = JSON.stringify({ "2026-12-23|quotidien||paris": { ids: [1], empreinte: "x" }, "2026-12-24|quotidien||paris": { ids: [2], empreinte: "x" }, "2026-12-25|quotidien||paris": { ids: "non", empreinte: "x" } });
    expect(Object.keys(lirePartageesDepuis(brut, "2026-12-24"))).toEqual(["2026-12-24|quotidien||paris"]);
    expect(lirePartageesDepuis("{", "2026-12-24")).toEqual({});
    expect(lirePartageesDepuis("null", "2026-12-24")).toEqual({});
  });
});
