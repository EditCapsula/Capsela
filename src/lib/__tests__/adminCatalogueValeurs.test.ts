import { describe, expect, it } from "vitest";
import {
  OCCASIONS_CATALOGUE,
  SAISONS_CATALOGUE,
  STYLES_CATALOGUE,
  basculer,
  changements,
  colonneDepuisListe,
  lienAffiliationSaisi,
  lignesDuJournal,
  listeDepuisColonne,
  saisonsDepuisColonne,
  valeursInconnues,
} from "../adminCatalogueValeurs";

// L'administration du catalogue (01/12/2026) : seules les valeurs que le moteur connaît se choisissent ; une valeur inconnue déjà en
// base n'est jamais effacée.
describe("les valeurs de l'administration", () => {
  it("les neuf styles du moteur, les quatre saisons, les occasions sans « all »", () => {
    expect(STYLES_CATALOGUE).toHaveLength(9);
    expect(STYLES_CATALOGUE).toContain("Classique chic");
    expect(SAISONS_CATALOGUE).toEqual(["Printemps", "Été", "Automne", "Hiver"]);
    expect(OCCASIONS_CATALOGUE.map((o) => o.valeur)).not.toContain("all");
  });
  it("une colonne en liste : sans vide ni doublon", () => {
    expect(listeDepuisColonne("Créatif, , créatif,Classique chic")).toEqual(["Créatif", "Classique chic"]);
    expect(listeDepuisColonne(null)).toEqual([]);
  });
  it("la liste remise en colonne : l'ordre du moteur d'abord, les inconnues conservées ensuite ; vide : null", () => {
    expect(colonneDepuisListe(["Hiver", "Automne"], SAISONS_CATALOGUE)).toBe("Automne, Hiver");
    expect(colonneDepuisListe(["festive", "quotidien"], ["quotidien", "soiree"])).toBe("quotidien, festive");
    expect(colonneDepuisListe([], SAISONS_CATALOGUE)).toBeNull();
  });
  it("les valeurs inconnues sont repérées, et « Toutes saisons » se lit comme les quatre", () => {
    expect(valeursInconnues("Créatif, Vintage", STYLES_CATALOGUE)).toEqual(["Vintage"]);
    expect(saisonsDepuisColonne("Toutes saisons")).toEqual(["Printemps", "Été", "Automne", "Hiver"]);
    expect(saisonsDepuisColonne("Automne, Hiver")).toEqual(["Automne", "Hiver"]);
  });
  it("basculer ajoute ou retire, sans tenir compte des accents", () => {
    expect(basculer(["Été"], "Hiver")).toEqual(["Été", "Hiver"]);
    expect(basculer(["Ete", "Hiver"], "Été")).toEqual(["Hiver"]);
  });
  it("le lien d'affiliation : vide ou https seulement", () => {
    expect(lienAffiliationSaisi("  ")).toEqual({ ok: true, valeur: null });
    expect(lienAffiliationSaisi("https://www.awin1.com/cread.php?a=1")).toEqual({ ok: true, valeur: "https://www.awin1.com/cread.php?a=1" });
    expect(lienAffiliationSaisi("http://exemple.fr").ok).toBe(false);
    expect(lienAffiliationSaisi("pas un lien").ok).toBe(false);
  });
  it("seules les colonnes modifiables qui changent sont envoyées", () => {
    expect(changements({ name: "Robe", styles: "Créatif" }, { name: "Robe", styles: "Créatif, Glamour" })).toEqual({ styles: "Créatif, Glamour" });
    expect(changements({ name: "Robe" }, { name: "Robe" })).toEqual({});
    expect(changements({}, { url_image: "x" } as never)).toEqual({});
  });
  it("le journal se lit en lignes, colonnes nommées seulement", () => {
    expect(lignesDuJournal({ saison_capsule: "Été", image_status: "ready" }, { saison_capsule: "Été, Automne", image_status: "generating" })).toEqual([
      "Saisons : Été → Été, Automne",
    ]);
    expect(lignesDuJournal({ url_image: "a" }, { url_image: "b" })).toEqual(["Image changée"]);
  });
});
