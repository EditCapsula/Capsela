import { describe, expect, it } from "vitest";
import { ouvreLesFetes, rappelsDesFetes, type RappelsGardes } from "../rappelsFetes";
import { ouvreLaTenueDuJour } from "../notifications";

const le = (jour: number, heure = 9, minute = 0, mois = 11) => new Date(2026, mois, jour, heure, minute);
const moments = (d: Date, gardes: RappelsGardes = {}) => rappelsDesFetes(d, gardes, "fr").map((r) => [r.cle, r.at]);

describe("rappels des fêtes (22/12/2026)", () => {
  it("avant le 23 à 18 h : Noël le 23, Nouvel An le 29", () => {
    expect(moments(le(22))).toEqual([["noel-2026", le(23, 18)], ["nouvel-an-2026", le(29, 18)]]);
  });
  it("première ouverture après l'heure : le 24 à 11 h, puis plus rien pour Noël", () => {
    expect(moments(le(23, 18))[0]).toEqual(["noel-2026", le(24, 11)]);
    expect(moments(le(24, 11))).toEqual([["nouvel-an-2026", le(29, 18)]]);
    expect(moments(le(30))).toEqual([["nouvel-an-2026", le(31, 11)]]);
    expect(moments(le(31, 12))).toEqual([]);
  });
  it("un rappel déjà envoyé n'est pas envoyé une seconde fois", () => {
    const gardes = { "noel-2026": le(23, 18).getTime(), "nouvel-an-2026": le(29, 18).getTime() };
    expect(moments(le(23, 19), gardes)).toEqual([["nouvel-an-2026", le(29, 18)]]);
    expect(moments(le(30), gardes)).toEqual([]);
    // Celui d'une autre année ne compte pas.
    expect(moments(le(22), { "noel-2025": 1 })).toHaveLength(2);
  });
  it("hors décembre : rien", () => {
    expect(moments(le(30, 9, 0, 10))).toEqual([]);
    expect(moments(le(1, 9, 0, 0))).toEqual([]);
  });
  it("dans la langue de l'app", () => {
    expect(rappelsDesFetes(le(22), {}, "fr")[0].titre).toBe("Quoi porter au réveillon de Noël ?");
    expect(rappelsDesFetes(le(22), {}, "en")[0].titre).toBe("What to wear on Christmas Eve?");
  });
  it("le toucher ouvre les fêtes, pas la tenue du jour", () => {
    for (const r of rappelsDesFetes(le(22), {}, "fr")) {
      expect(ouvreLesFetes(r.id)).toBe(true);
      expect(ouvreLaTenueDuJour(r.id)).toBe(false);
    }
    expect(ouvreLesFetes(1)).toBe(false);
  });
});
