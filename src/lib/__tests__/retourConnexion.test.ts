import { describe, expect, it } from "vitest";
import { lireErreurConnexion, urlSansErreur } from "../retourConnexion";

// Retour de connexion refusé (04/12/2026) : l'URL signalée, telle quelle.
const SIGNALEE = "https://capsela.app/?error=invalid_request&error_code=bad_oauth_state&error_description=OAuth+state+not+found+or+expired";

describe("retour de connexion refusé", () => {
  it("le cas signalé : la page de connexion a expiré", () => {
    expect(lireErreurConnexion(SIGNALEE)).toMatch(/^La connexion n'a pas abouti : la page de connexion a expiré/);
  });

  it("dans le fragment aussi ; annulation ; autre erreur", () => {
    expect(lireErreurConnexion("https://capsela.app/#error=access_denied&error_description=x")).toMatch(/annulée/);
    expect(lireErreurConnexion("https://capsela.app/?error=server_error")).toBe("La connexion n'a pas abouti. Réessaie dans un instant.");
  });

  it("rien à dire sans erreur, ni pour un lien de mot de passe (son propre parcours)", () => {
    expect(lireErreurConnexion("https://capsela.app/")).toBeNull();
    expect(lireErreurConnexion("https://capsela.app/?code=abc")).toBeNull();
    expect(lireErreurConnexion("https://capsela.app/?reinitialisation=1&error_code=otp_expired")).toBeNull();
    expect(lireErreurConnexion("pas une url")).toBeNull();
  });

  it("nettoie l'URL en gardant le reste", () => {
    expect(urlSansErreur(SIGNALEE)).toBe("https://capsela.app/");
    expect(urlSansErreur("https://capsela.app/?maquettes=1&error=x#error_code=y&a=1")).toBe("https://capsela.app/?maquettes=1#a=1");
  });
});
