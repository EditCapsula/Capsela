import { describe, expect, it } from "vitest";
import { origineAutorisee, siteNormalise, verifierDemande } from "../../../supabase/functions/_shared/demandeMarque";

// La demande d'une marque (11/12/2026, brief « site vitrine », 4) : ce que la fonction demande-marque accepte avant d'enregistrer.
describe("demande d'une marque", () => {
  it("accepte une demande complète et normalise le site et l'e-mail", () => {
    const v = verifierDemande({ marque: "  Maison  Exemple ", site: "maison-exemple.fr", email: "Contact@Maison-Exemple.fr", langue: "en", adresse: "" });
    expect(v).toEqual({ ok: true, demande: { marque: "Maison Exemple", site: "https://maison-exemple.fr", email: "contact@maison-exemple.fr", langue: "en" } });
  });

  it("refuse un champ manquant, un e-mail ou un site illisible", () => {
    expect(verifierDemande({ marque: "", site: "a.fr", email: "a@b.fr" })).toEqual({ ok: false, raison: "champs" });
    expect(verifierDemande({ marque: "M", site: "a.fr", email: "pas-un-email" })).toEqual({ ok: false, raison: "champs" });
    expect(verifierDemande({ marque: "M", site: "javascript:alert(1)", email: "a@b.fr" })).toEqual({ ok: false, raison: "champs" });
    expect(verifierDemande({ marque: "M".repeat(121), site: "a.fr", email: "a@b.fr" })).toEqual({ ok: false, raison: "champs" });
    expect(verifierDemande(null)).toEqual({ ok: false, raison: "champs" });
  });

  it("reconnaît un robot au champ piège rempli", () => {
    expect(verifierDemande({ marque: "M", site: "a.fr", email: "a@b.fr", adresse: "12 rue" })).toEqual({ ok: false, raison: "robot" });
  });

  it("garde le chemin d'un site, refuse un nom sans domaine", () => {
    expect(siteNormalise("https://boutique.exemple.com/fr/")).toBe("https://boutique.exemple.com/fr");
    expect(siteNormalise("localhost")).toBeNull();
  });

  it("n'accepte que les origines du site et l'essai local", () => {
    expect(origineAutorisee("https://www.capsela.app")).toBe(true);
    expect(origineAutorisee("https://capsela.app")).toBe(true);
    expect(origineAutorisee("http://127.0.0.1:4321")).toBe(true);
    expect(origineAutorisee("https://capsela.app.evil.com")).toBe(false);
    expect(origineAutorisee(null)).toBe(false);
  });
});
