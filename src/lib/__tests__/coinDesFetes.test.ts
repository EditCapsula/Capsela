import { describe, expect, it } from "vitest";
import { representativeWeatherFor } from "../capsule";
import { MOMENTS_FETES, coinDesFetesOuvert, momentsAVenir, composerTenuesDeFete, estPieceDeFete, piecesDeFeteDuStyle, poolDesFetes, porteLaMatiereDuMoment } from "../coinDesFetes";
import { isCompleteOutfit } from "../logic";
import type { CategoryKey, Item, ShoeType } from "../types";

// Le coin des fêtes (10/12/2026, coinDesFetes.ts) : réveillon de Noël et Nouvel An, du 1er décembre au 1er janvier.

const p = (id: number, cat: CategoryKey, name: string, over: Partial<Item> = {}): Item =>
  ({ id, name, cat, color: "Noir", hex: "#2A2724", season: "Toutes saisons", worn: null, matiere: "Coton", ...over }) as Item;
const hiver = representativeWeatherFor("Hiver");
const [reveillon, nouvelAn] = MOMENTS_FETES;

describe("le calendrier du coin", () => {
  it("ouvert du 1er décembre au 1er janvier, fermé avant et après", () => {
    expect(coinDesFetesOuvert(new Date(2026, 11, 1))).toBe(true);
    expect(coinDesFetesOuvert(new Date(2026, 11, 24))).toBe(true);
    expect(coinDesFetesOuvert(new Date(2026, 11, 31))).toBe(true);
    expect(coinDesFetesOuvert(new Date(2027, 0, 1))).toBe(true);
    expect(coinDesFetesOuvert(new Date(2027, 0, 2))).toBe(false);
    expect(coinDesFetesOuvert(new Date(2026, 10, 30))).toBe(false);
  });
  it("le réveillon jusqu'au 25 décembre, le Nouvel An jusqu'au 1er janvier", () => {
    const cles = (d: Date) => momentsAVenir(d).map((m) => m.cle);
    expect(cles(new Date(2026, 11, 10))).toEqual(["reveillon", "nouvel_an"]);
    expect(cles(new Date(2026, 11, 25))).toEqual(["reveillon", "nouvel_an"]);
    expect(cles(new Date(2026, 11, 26))).toEqual(["nouvel_an"]);
    expect(cles(new Date(2027, 0, 1))).toEqual(["nouvel_an"]);
    expect(cles(new Date(2027, 0, 2))).toEqual([]);
  });
});

describe("les pièces de fête", () => {
  it("se reconnaissent au nom, au sous-type ou à la matière", () => {
    expect(estPieceDeFete(p(1, "jupe", "Jupe à sequins"))).toBe(true);
    expect(estPieceDeFete(p(1, "haut", "Top", { matiere: "Velours" } as Partial<Item>))).toBe(true);
    expect(estPieceDeFete(p(1, "robe", "Robe en satin"))).toBe(true);
    expect(estPieceDeFete(p(1, "pantalon", "Pantalon lamé"))).toBe(true);
    expect(estPieceDeFete(p(1, "haut", "T-shirt blanc"))).toBe(false);
    // Pas le velours côtelé (matière de jour), même normalisé en « Velours » ; pas les chaussons.
    expect(estPieceDeFete({ ...p(1, "pantalon", "Pantalon droit", { matiere: "Velours" } as Partial<Item>), matiereBrute: "Velours côtelé" })).toBe(false);
    expect(estPieceDeFete(p(1, "chaussures", "Chaussons en velours"))).toBe(false);
  });
  it("les matières de chaque moment", () => {
    expect(porteLaMatiereDuMoment(p(1, "jupe", "Jupe à paillettes"), nouvelAn)).toBe(true);
    expect(porteLaMatiereDuMoment(p(1, "pull", "Pull en cachemire"), reveillon)).toBe(true);
    expect(porteLaMatiereDuMoment(p(1, "pull", "Pull en cachemire"), nouvelAn)).toBe(false);
  });
  it("du catalogue : de l'univers et d'un style du profil seulement, rien sans style", () => {
    const catalogue = [
      p(100001, "jupe", "Jupe à sequins", { genre: "femme", styleTags: ["Glamour"] } as Partial<Item>),
      p(100002, "pantalon", "Pantalon en velours", { genre: "homme", styleTags: ["Glamour"] } as Partial<Item>),
      p(100003, "robe", "Robe en satin", { genre: "femme", styleTags: ["Minimaliste"] } as Partial<Item>),
      p(100004, "haut", "T-shirt blanc", { genre: "femme", styleTags: ["Glamour"] } as Partial<Item>),
    ];
    expect(piecesDeFeteDuStyle(catalogue, "femme", ["glamour"]).map((x) => x.id)).toEqual([100001]);
    expect(piecesDeFeteDuStyle(catalogue, "homme", ["glamour"]).map((x) => x.id)).toEqual([100002]);
    expect(piecesDeFeteDuStyle(catalogue, "femme", [])).toEqual([]);
  });
  it("le pool des fêtes ajoute les pièces de fête sans doublon", () => {
    const base = [p(1, "haut", "Chemise")];
    expect(poolDesFetes(base, [base[0], p(2, "jupe", "Jupe à sequins")]).map((x) => x.id)).toEqual([1, 2]);
  });
});

describe("les tenues d'un moment", () => {
  const pool = [
    p(1, "haut", "Top en satin noir", { subtype: "Top", rolePiece: "base", niveauFormalite: 4 }),
    p(2, "haut", "Blouse en soie ivoire", { subtype: "Blouse", rolePiece: "base", niveauFormalite: 4, color: "Ivoire", hex: "#EFE6D6" }),
    p(3, "jupe", "Jupe à sequins dorée", { niveauFormalite: 4, color: "Doré", hex: "#C9A24A" }),
    p(4, "pantalon", "Pantalon fluide noir", { niveauFormalite: 4 }),
    p(5, "jupe", "Jupe midi en velours", { niveauFormalite: 4, color: "Bordeaux", hex: "#6B1F2A" }),
    p(6, "chaussures", "Escarpins noirs", { shoeType: "Escarpins" as ShoeType, niveauFormalite: 4 }),
    p(7, "chaussures", "Sandales à talons dorées", { shoeType: "Sandales à talons" as ShoeType, niveauFormalite: 4, color: "Doré", hex: "#C9A24A" }),
  ];
  const tenues = (moment = nouvelAn) =>
    composerTenuesDeFete({ pool, meteo: hiver, moment, preferredHexes: [], gender: "femme", morphology: null });

  it("au plus trois tenues, toutes complètes et toutes différentes", () => {
    const t = tenues();
    expect(t.length).toBeGreaterThan(0);
    expect(t.length).toBeLessThanOrEqual(3);
    for (const x of t) expect(isCompleteOutfit(x.ids.map((id) => pool.find((q) => q.id === id)!))).toBe(true);
    expect(new Set(t.map((x) => [...x.ids].sort().join(","))).size).toBe(t.length);
  });
  it("classées par note décroissante", () => {
    const t = tenues();
    for (let i = 1; i < t.length; i++) expect(t[i - 1].note).toBeGreaterThanOrEqual(t[i].note);
  });
  it("pour le Nouvel An, la première tenue porte une matière du moment", () => {
    let avecMatiere = 0;
    for (let i = 0; i < 10; i++) {
      const premiere = tenues()[0];
      if (premiere.ids.some((id) => porteLaMatiereDuMoment(pool.find((q) => q.id === id)!, nouvelAn))) avecMatiere++;
    }
    expect(avecMatiere).toBe(10);
  });
  it("sans pièce possible, aucune tenue", () => {
    expect(composerTenuesDeFete({ pool: [p(1, "haut", "Top")], meteo: hiver, moment: reveillon, preferredHexes: [], gender: "femme", morphology: null })).toEqual([]);
  });
});
