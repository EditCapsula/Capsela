import { describe, expect, it } from "vitest";
import { urlNotation } from "../notation";

// Noter Capsela (04/12/2026) : l'adresse de l'avis selon la plateforme.
describe("urlNotation", () => {
  it("Google Play par l'identifiant de l'app ; App Store par la fiche enregistrée, sur l'écran d'avis", () => {
    expect(urlNotation("android", null)).toBe("https://play.google.com/store/apps/details?id=app.capsela");
    expect(urlNotation("ios", "https://apps.apple.com/fr/app/capsela/id123456789")).toBe("https://apps.apple.com/fr/app/capsela/id123456789?action=write-review");
  });
  it("rien sur le web, ni sur iPhone sans fiche App Store connue", () => {
    expect(urlNotation(null, null)).toBeNull();
    expect(urlNotation("ios", null)).toBeNull();
    expect(urlNotation("ios", "https://exemple.com/app")).toBeNull();
  });
});
