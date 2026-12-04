import { describe, expect, it } from "vitest";
import { annuelMeilleureValeur, montantDuPrix, type FormuleStore } from "../achats";

// Le badge « Meilleure valeur » (04/12/2026) : jamais affirmé sans que les prix le montrent.
const f = (duree: "annuel" | "mensuel", prix: string, prixMensuel: string | null = null): FormuleStore => ({ duree, prix, prixMensuel, paquet: null });

describe("meilleure valeur", () => {
  it("lit les prix des stores, quelle que soit l'écriture", () => {
    expect(montantDuPrix("54,99 €")).toBe(54.99);
    expect(montantDuPrix("$4.58")).toBe(4.58);
    expect(montantDuPrix("1 099,00 kr")).toBe(1099);
    expect(montantDuPrix("1,099.00")).toBe(1099);
    expect(montantDuPrix("gratuit")).toBeNull();
  });
  it("le badge seulement quand l'annuel revient moins cher par mois", () => {
    expect(annuelMeilleureValeur([f("annuel", "64,99 €", "5,41 €"), f("mensuel", "9,99 €")])).toBe(true);
    expect(annuelMeilleureValeur([f("annuel", "64,99 €"), f("mensuel", "9,99 €")])).toBe(true);
    expect(annuelMeilleureValeur([f("annuel", "149,99 €", "12,49 €"), f("mensuel", "9,99 €")])).toBe(false);
    expect(annuelMeilleureValeur([f("annuel", "64,99 €", "5,41 €")])).toBe(false);
  });
});
