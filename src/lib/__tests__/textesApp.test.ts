import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ASTUCES } from "../astuces";
import { CENTRE_AIDE } from "../centreAide";
import { astucesDepuis, centreAideDepuis, erreurLigne, ligneValide, ordreSuivant, remplirTexte, type LigneTexte } from "../textesApp";

// 03/12/2026, demandé : les astuces et le centre d'aide modifiables depuis l'Administration (migration 0071).

const ligne = (over: Partial<LigneTexte>): LigneTexte => ({
  id: 1, type: "astuce", rubrique: null, ordre: 10, titre: null, texte: "Une astuce.", titre_en: null, texte_en: null, visible: true, ...over,
});

describe("textes de l'app", () => {
  it("sans ligne (avant la migration, hors ligne), les textes du code", () => {
    expect(astucesDepuis(null).map((a) => a.fr)).toEqual([...ASTUCES]);
    expect(centreAideDepuis(null)).toBe(CENTRE_AIDE);
    expect(astucesDepuis([ligne({ visible: false })]).map((a) => a.fr)).toEqual([...ASTUCES]);
  });

  it("les astuces visibles, dans l'ordre, avec leur anglais", () => {
    const a = astucesDepuis([ligne({ id: 2, ordre: 20, texte: "B" }), ligne({ id: 1, ordre: 10, texte: "A", texte_en: "A en" }), ligne({ id: 3, texte: "C", visible: false })]);
    expect(a).toEqual([{ fr: "A", en: "A en" }, { fr: "B", en: null }]);
  });

  it("le centre d'aide groupé par rubrique, dans l'ordre de la première question", () => {
    const themes = centreAideDepuis([
      ligne({ id: 1, type: "aide", rubrique: "Capsule", titre: "Q2", texte: "R2", ordre: 30 }),
      ligne({ id: 2, type: "aide", rubrique: "Dressing", titre: "Q1", texte: "R1", ordre: 10 }),
      ligne({ id: 3, type: "aide", rubrique: "Capsule", titre: "Q3", texte: "Sans abonnement, {generations} fois.", ordre: 40 }),
    ]);
    expect(themes.map((t) => t.titre)).toEqual(["Dressing", "Capsule"]);
    expect(themes[1].questions.map((q) => q.question)).toEqual(["Q2", "Q3"]);
    expect(themes[1].questions[1].reponse).not.toContain("{generations}");
  });

  it("remplirTexte : les variables connues, les autres intactes", () => {
    expect(remplirTexte("{generations} fois")).toMatch(/^\S+ fois$/);
    expect(remplirTexte("{generations} fois")).not.toContain("{");
    expect(remplirTexte("{inconnue}")).toBe("{inconnue}");
  });

  it("erreurLigne, ordreSuivant, ligneValide", () => {
    expect(erreurLigne({ type: "astuce", rubrique: null, titre: null, texte: " " })).toMatch(/astuce/);
    expect(erreurLigne({ type: "aide", rubrique: "", titre: "Q", texte: "R" })).toMatch(/rubrique/);
    expect(erreurLigne({ type: "aide", rubrique: "X", titre: "Q", texte: "{prix}" })).toMatch(/inconnue/);
    expect(erreurLigne({ type: "aide", rubrique: "X", titre: "Q", texte: "R {generations}" })).toBeNull();
    expect(ordreSuivant([ligne({ ordre: 70 }), ligne({ type: "aide", ordre: 90, rubrique: "X", titre: "Q" })], "astuce")).toBe(80);
    expect(ligneValide(ligne({}))).toBe(true);
    expect(ligneValide({ id: "1", type: "astuce" })).toBe(false);
  });

  it("la migration 0071 recopie les textes du code à l'identique", () => {
    const sql = readFileSync("supabase/migrations/0071_textes_app.sql", "utf8");
    const enSql = (s: string) => s.replace(/'/g, "''");
    for (const a of ASTUCES) expect(sql).toContain(enSql(a));
    for (const t of CENTRE_AIDE) for (const q of t.questions) expect(sql).toContain(enSql(q.question));
  });
});
