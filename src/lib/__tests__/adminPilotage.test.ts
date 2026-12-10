import { describe, expect, it } from "vitest";
import { estFonctionAbsente, identifiantAbrege, libelleConnexion, libelleSource, lignesRepartition, pourcentage } from "../adminPilotage";

describe("adminPilotage", () => {
  it("reconnaît une fonction absente (migration 0072 non exécutée)", () => {
    expect(estFonctionAbsente({ code: "PGRST202", message: "Could not find the function public.admin_statistiques" })).toBe(true);
    expect(estFonctionAbsente({ code: "42883", message: "function does not exist" })).toBe(true);
    expect(estFonctionAbsente({ code: "42501", message: "Accès réservé à l'administration." })).toBe(false);
    expect(estFonctionAbsente(null)).toBe(false);
  });

  it("ne donne pas de pourcentage sans total", () => {
    expect(pourcentage(3, 0)).toBeNull();
    expect(pourcentage(1, 3)).toBe(33);
    expect(pourcentage(2, 2)).toBe(100);
  });

  it("abrège l'identifiant d'un compte", () => {
    expect(identifiantAbrege("3f2a9c1e-1111-2222-3333-444455556666")).toBe("3f2a9c1e…");
    expect(identifiantAbrege("abc")).toBe("abc");
  });

  it("nomme les sources d'abonnement et les connexions", () => {
    expect(libelleSource("app_store")).toBe("App Store");
    expect(libelleSource("play_store")).toBe("Google Play");
    expect(libelleSource("manuel")).toBe("Attribué à la main");
    expect(libelleSource(null)).toBe("—");
    expect(libelleConnexion("apple")).toBe("Apple");
    expect(libelleConnexion(undefined)).toBe("E-mail et mot de passe");
  });

  it("range une répartition, la plus fréquente d'abord, avec sa part", () => {
    expect(lignesRepartition({ f_poire: 2, f_sablier: 5, non_renseignee: 3 }, 10)).toEqual([
      { cle: "f_sablier", n: 5, part: 50 },
      { cle: "non_renseignee", n: 3, part: 30 },
      { cle: "f_poire", n: 2, part: 20 },
    ]);
    expect(lignesRepartition({ a: 1 }, 0)[0].part).toBeNull();
  });
});
