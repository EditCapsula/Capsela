import { describe, expect, it } from "vitest";
import { actualitesDisponiblesIci, demanderLesActualites, ecranDuMessage, synchroniserActualites } from "../actualites";

describe("actualités (22/12/2026)", () => {
  it("un message ouvre l'écran demandé, l'accueil sinon", () => {
    expect(ecranDuMessage({ ecran: "fetes" })).toBe("fetes");
    expect(ecranDuMessage({ ecran: "dressing" })).toBe("wardrobe");
    for (const d of [undefined, null, {}, { ecran: "adminCatalogue" }, { ecran: "toString" }, { ecran: 3 }, "fetes"]) expect(ecranDuMessage(d)).toBe("home");
  });
  it("la question n'est posée qu'une fois, à qui reçoit déjà des notifications", () => {
    const oui = { disponible: true, choix: undefined, autorisee: true, accueilDecouvert: true };
    expect(demanderLesActualites(oui)).toBe(true);
    expect(demanderLesActualites({ ...oui, choix: false })).toBe(false);
    expect(demanderLesActualites({ ...oui, choix: true })).toBe(false);
    expect(demanderLesActualites({ ...oui, autorisee: false })).toBe(false);
    expect(demanderLesActualites({ ...oui, accueilDecouvert: false })).toBe(false);
    expect(demanderLesActualites({ ...oui, disponible: false })).toBe(false);
  });
  it("hors de l'app Android configurée : rien n'est appelé", async () => {
    expect(actualitesDisponiblesIci()).toBe(false);
    expect(await synchroniserActualites(true, true)).toBe("indisponible");
  });
});
