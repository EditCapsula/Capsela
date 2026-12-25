import { describe, expect, it } from "vitest";
import { composerSlides, slidesDuJour } from "../carrousel";
import { dimancheDePaques, feteDuJour, jourFerie, paysDuCalendrier } from "../feriesEtFetes";
import { occasionParDefaut } from "../jourConsulte";
import { DEFAULT_PREFS } from "../profile";

const jour = (a: number, m: number, j: number) => new Date(a, m - 1, j);
const prefs = { ...DEFAULT_PREFS, workDays: ["Lun", "Mar", "Mer", "Jeu", "Ven"], onVacation: false, conges: [] };

describe("paysDuCalendrier", () => {
  it("prend le pays de la ville de la météo", () => {
    expect(paysDuCalendrier("BE", false, "fr-FR")).toBe("BE");
  });
  it("une ville réelle hors de la liste : aucun calendrier, même si l'appareil est réglé en France", () => {
    expect(paysDuCalendrier("JP", false, "fr-FR")).toBeNull();
  });
  it("la ville par défaut ne dit rien : la région de l'appareil", () => {
    expect(paysDuCalendrier("FR", true, "fr-CH")).toBe("CH");
    expect(paysDuCalendrier("", false, "fr_LU")).toBe("LU");
    expect(paysDuCalendrier(null, true, "fr")).toBeNull();
  });
});

describe("jourFerie", () => {
  it("calcule Pâques", () => {
    expect(dimancheDePaques(2026)).toEqual(jour(2026, 4, 5));
    expect(dimancheDePaques(2027)).toEqual(jour(2027, 3, 28));
  });
  it("les fériés fixes et mobiles de France", () => {
    expect(jourFerie(jour(2026, 12, 25), "FR")).toBe("Noël");
    expect(jourFerie(jour(2026, 4, 6), "FR")).toBe("Lundi de Pâques");
    expect(jourFerie(jour(2026, 5, 14), "FR")).toBe("Ascension");
    expect(jourFerie(jour(2026, 5, 25), "FR")).toBe("Lundi de Pentecôte");
    expect(jourFerie(jour(2026, 7, 14), "FR")).toBe("Fête nationale");
    expect(jourFerie(jour(2026, 12, 24), "FR")).toBeNull();
  });
  it("chaque pays a les siens", () => {
    expect(jourFerie(jour(2026, 7, 21), "BE")).toBe("Fête nationale");
    expect(jourFerie(jour(2026, 7, 14), "BE")).toBeNull();
    expect(jourFerie(jour(2026, 12, 26), "LU")).toBe("Saint-Étienne");
    expect(jourFerie(jour(2026, 12, 26), "FR")).toBeNull();
    expect(jourFerie(jour(2026, 8, 1), "CH")).toBe("Fête nationale");
    expect(jourFerie(jour(2026, 12, 25), null)).toBeNull();
  });
});

describe("occasionParDefaut et le calendrier", () => {
  it("le vendredi 25 décembre 2026 n'est pas travaillé : c'est Noël", () => {
    expect(occasionParDefaut(prefs, jour(2026, 12, 25))).toBe("travail_formel");
    expect(occasionParDefaut(prefs, jour(2026, 12, 25), "FR")).toBe("quotidien");
  });
  it("Noël l'emporte sur les congés", () => {
    expect(occasionParDefaut({ ...prefs, onVacation: true }, jour(2026, 12, 25), "FR")).toBe("quotidien");
  });
  it("un férié sans fête : un jour de repos", () => {
    expect(occasionParDefaut(prefs, jour(2026, 5, 14), "FR")).toBe("quotidien");
    expect(occasionParDefaut({ ...prefs, onVacation: true }, jour(2026, 5, 14), "FR")).toBe("cocooning");
  });
  it("un réveillon ne change pas la journée", () => {
    expect(occasionParDefaut(prefs, jour(2026, 12, 24), "FR")).toBe("travail_formel");
  });
  it("le jour de l'An", () => {
    expect(occasionParDefaut(prefs, jour(2027, 1, 1), "BE")).toBe("quotidien");
  });
});

describe("le carrousel d'un jour de fête", () => {
  const propositions = { quotidien: [4, 5, 6], soiree: [7, 8, 9], travail: [1, 2, 3] };
  it("le 25 décembre, la tenue du jour s'intitule « Pour Noël »", () => {
    const fete = feteDuJour(jour(2026, 12, 25), "FR");
    const s = composerSlides({ tenueDuJour: [20, 21], occasion: "quotidien", planAujourdhui: false, propositions, jour: "repos", fete });
    expect(s[0].surtitre).toBe("Pour Noël");
    expect(s.filter((x) => x.surtitre === "Pour Noël")).toHaveLength(1);
  });
  it("le 24, un jour travaillé : la carte du réveillon suit la tenue de la journée", () => {
    const fete = feteDuJour(jour(2026, 12, 24), "FR");
    expect(slidesDuJour("travail", fete).slice(0, 2)).toEqual(["soiree", "travail"]);
    const s = composerSlides({ tenueDuJour: [20, 21], occasion: "travail_formel", planAujourdhui: false, propositions, jour: "travail", fete });
    expect(s.map((x) => x.surtitre).slice(0, 2)).toEqual(["Pour le travail", "Pour le réveillon de Noël"]);
  });
  it("sans calendrier connu, rien ne change", () => {
    expect(feteDuJour(jour(2026, 12, 25), null)).toBeNull();
    expect(slidesDuJour("travail", null)).toEqual(slidesDuJour("travail"));
  });
});
