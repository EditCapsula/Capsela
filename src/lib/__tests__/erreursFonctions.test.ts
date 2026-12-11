import { describe, expect, it } from "vitest";
import { erreurRendue } from "../../../supabase/functions/_shared/erreursFonctions";
import { alertesErreurs, libelleErreur, libelleFonction, type GroupeErreurs } from "../adminPilotage";

// Le journal des erreurs des fonctions et l'alerte du Suivi technique (11/12/2026).
describe("erreurs rendues par une fonction", () => {
  it("reconnaît une erreur au statut, à ok: false ou à un code sans ok", () => {
    expect(erreurRendue(503, { ok: false, code: "credits_epuises" })).toEqual({ code: "credits_epuises", statut: 503 });
    expect(erreurRendue(200, { ok: false, code: "limite" })).toEqual({ code: "limite", statut: 200 });
    expect(erreurRendue(200, { code: "indisponible" })).toEqual({ code: "indisponible", statut: 200 });
    expect(erreurRendue(500, { error: "texte libre avec une donnée" })).toEqual({ code: "http_500", statut: 500 });
  });

  it("une réponse réussie n'est pas une erreur", () => {
    expect(erreurRendue(200, { ok: true, url: "https://x" })).toBeNull();
    expect(erreurRendue(200, { url: "https://x" })).toBeNull();
    expect(erreurRendue(200, null)).toBeNull();
  });

  it("ne garde jamais un code qui ne ressemble pas à un code", () => {
    expect(erreurRendue(400, { code: "Une phrase, avec un e-mail@exemple.fr" })).toEqual({ code: "http_400", statut: 400 });
  });
});

describe("alerte du Suivi technique", () => {
  const g = (code: string, comptes: number, fonction = "detourer-photo"): GroupeErreurs => ({ fonction, code, occurrences: comptes * 2, comptes, premiere: "", derniere: "" });

  it("alerte dès deux comptes sur la même erreur de service", () => {
    expect(alertesErreurs([g("credits_epuises", 2), g("fournisseur_indisponible", 1)]).map((x) => x.code)).toEqual(["credits_epuises"]);
  });

  it("n'alerte jamais sur une erreur d'usage, même fréquente", () => {
    expect(alertesErreurs([g("quota_atteint", 12), g("photo_invalide", 5), g("http_401", 3)])).toEqual([]);
  });

  it("dit la fonction et l'erreur en clair", () => {
    expect(libelleFonction("detourer-photo")).toBe("Détourage d'une photo");
    expect(libelleErreur("credits_epuises")).toBe("Crédits du fournisseur épuisés");
    expect(libelleErreur("http_502")).toBe("Erreur 502");
    expect(libelleErreur("inconnu_x")).toBe("inconnu_x");
  });
});
