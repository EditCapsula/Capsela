import { describe, expect, it, vi } from "vitest";

vi.mock("@capacitor/core", () => ({ Capacitor: { getPlatform: () => "web" } }));

import { dureeDuPaquetWeb, formulesWeb } from "../achatsWeb";
import { sourceDuStore } from "../../../supabase/functions/_shared/revenuecat";

const paquet = (packageType: string, prix: string, parMois?: string) => ({
  packageType,
  webBillingProduct: { currentPrice: { formattedPrice: prix }, pricePerMonth: parMois ? { formattedPrice: parMois } : null },
});

describe("RevenueCat Web Billing (17/12/2026)", () => {
  it("seuls les paquets mensuel et annuel sont proposés", () => {
    expect(dureeDuPaquetWeb("$rc_annual")).toBe("annuel");
    expect(dureeDuPaquetWeb("$rc_monthly")).toBe("mensuel");
    expect(dureeDuPaquetWeb("$rc_lifetime")).toBeNull();
  });
  it("les formules reprennent les prix de RevenueCat, l'annuelle d'abord, l'équivalent mensuel pour elle seule", () => {
    const f = formulesWeb([paquet("$rc_monthly", "4,99 €", "4,99 €"), paquet("$rc_annual", "54,99 €", "4,58 €"), paquet("$rc_lifetime", "99 €")]);
    expect(f.map((x) => [x.duree, x.prix, x.prixMensuel])).toEqual([
      ["annuel", "54,99 €", "4,58 €"],
      ["mensuel", "4,99 €", null],
    ]);
  });
  it("le webhook range un achat web sous la source « web »", () => {
    expect(sourceDuStore("RC_BILLING")).toBe("web");
    expect(sourceDuStore("STRIPE")).toBe("web");
    expect(sourceDuStore("PLAY_STORE")).toBe("play_store");
    expect(sourceDuStore("APP_STORE")).toBe("app_store");
    expect(sourceDuStore(undefined)).toBe("app_store");
  });
});

describe("equivalentMensuel (17/12/2026)", () => {
  it("54,99 € par an : 4,58 € par mois, arrondi vers le bas", async () => {
    const { equivalentMensuel } = await import("../achats");
    expect(equivalentMensuel("54,99 €")).toBe("4,58 €");
    expect(equivalentMensuel("$59.99")).toBe("$4.99");
    expect(equivalentMensuel("Gratuit")).toBeNull();
  });
  it("une formule annuelle web sans prix par mois reçoit l'équivalent calculé", () => {
    expect(formulesWeb([paquet("$rc_annual", "54,99 €")])[0].prixMensuel).toBe("4,58 €");
  });
});
