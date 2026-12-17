import { describe, expect, it, vi } from "vitest";

vi.mock("@capacitor/core", () => ({ Capacitor: { getPlatform: () => "web" } }));

import { economieAnnuelle, type FormuleStore } from "../achats";

const f = (duree: "annuel" | "mensuel", prix: string): FormuleStore => ({ duree, prix, prixMensuel: null, paquet: {} });

describe("economieAnnuelle (17/12/2026) : douze mensualités moins l'annuel, au format du store", () => {
  it("54,99 € et 4,99 € : 4,89 €", () => {
    expect(economieAnnuelle([f("annuel", "54,99 €"), f("mensuel", "4,99 €")])).toBe("4,89 €");
  });
  it("garde la devise et le séparateur du store", () => {
    expect(economieAnnuelle([f("annuel", "$54.99"), f("mensuel", "$4.99")])).toBe("$4.89");
  });
  it("rien si l'annuel n'est pas moins cher, ou si un prix manque ou ne se lit pas", () => {
    expect(economieAnnuelle([f("annuel", "59,88 €"), f("mensuel", "4,99 €")])).toBeNull();
    expect(economieAnnuelle([f("annuel", "54,99 €")])).toBeNull();
    expect(economieAnnuelle([f("annuel", "Gratuit"), f("mensuel", "4,99 €")])).toBeNull();
  });
});
