import { describe, expect, it } from "vitest";
import { FILTRES_VIDES, categoriesPresentes, celluleCsv, csvDuCatalogue, filtrerCatalogue, nombreDeFiltres, nomDuCsv, type ArticleCatalogue } from "../adminCatalogueFiltres";

const piece = (id: number, p: Partial<ArticleCatalogue> = {}): ArticleCatalogue => ({
  id,
  name: `Pièce ${id}`,
  category: "Hauts",
  sous_type: null,
  url_image: "https://x/1.png",
  affiliate_image_url: null,
  genre: "femme",
  styles: "Minimaliste",
  saison_capsule: "Printemps, Été",
  occasions: "travail",
  niveau_formalite: "casual_chic",
  manches: null,
  longueur: null,
  couleur_dominante: "Blanc",
  hex: "#ffffff",
  lien_affiliation: null,
  frozen: false,
  ...p,
});

describe("filtrerCatalogue", () => {
  const pool = [
    piece(3, { name: "Blazer chocolat", category: "Vestes", genre: "homme", styles: "Classique, Minimaliste" }),
    piece(1, { name: "Pull écru", saison_capsule: "Toutes saisons", url_image: null, lien_affiliation: "https://p" }),
    piece(2, { name: "Robe noire", category: "Robes", frozen: true, occasions: "soiree, travail", niveau_formalite: "habille" }),
  ];

  it("sans filtre : tout, trié par numéro", () => {
    expect(filtrerCatalogue(pool, FILTRES_VIDES).map((a) => a.id)).toEqual([1, 2, 3]);
  });
  it("texte : nom sans accents, ou numéro exact", () => {
    expect(filtrerCatalogue(pool, { ...FILTRES_VIDES, texte: "ECRU" }).map((a) => a.id)).toEqual([1]);
    expect(filtrerCatalogue(pool, { ...FILTRES_VIDES, texte: "2" }).map((a) => a.id)).toEqual([2]);
  });
  it("style et occasion dans une colonne à plusieurs valeurs", () => {
    expect(filtrerCatalogue(pool, { ...FILTRES_VIDES, style: "classique" }).map((a) => a.id)).toEqual([3]);
    expect(filtrerCatalogue(pool, { ...FILTRES_VIDES, occasion: "soiree" }).map((a) => a.id)).toEqual([2]);
  });
  it("« Toutes saisons » compte pour l'hiver", () => {
    expect(filtrerCatalogue(pool, { ...FILTRES_VIDES, saison: "Hiver" }).map((a) => a.id)).toEqual([1]);
  });
  it("image, lien, état, catégorie, genre, formalité", () => {
    expect(filtrerCatalogue(pool, { ...FILTRES_VIDES, image: "sans" }).map((a) => a.id)).toEqual([1]);
    expect(filtrerCatalogue(pool, { ...FILTRES_VIDES, lien: "avec" }).map((a) => a.id)).toEqual([1]);
    expect(filtrerCatalogue(pool, { ...FILTRES_VIDES, etat: "gelees" }).map((a) => a.id)).toEqual([2]);
    expect(filtrerCatalogue(pool, { ...FILTRES_VIDES, etat: "actives" }).map((a) => a.id)).toEqual([1, 3]);
    expect(filtrerCatalogue(pool, { ...FILTRES_VIDES, categorie: "Vestes", genre: "homme" }).map((a) => a.id)).toEqual([3]);
    expect(filtrerCatalogue(pool, { ...FILTRES_VIDES, formalite: "habille" }).map((a) => a.id)).toEqual([2]);
  });
  it("catégories présentes, sans doublon ni vide", () => {
    expect(categoriesPresentes([...pool, piece(9, { category: null })])).toEqual(["Hauts", "Robes", "Vestes"]);
  });
  it("compte les filtres choisis", () => {
    expect(nombreDeFiltres(FILTRES_VIDES)).toBe(0);
    expect(nombreDeFiltres({ ...FILTRES_VIDES, texte: "a", genre: "homme" })).toBe(2);
  });
});

describe("CSV", () => {
  it("échappe point-virgule, guillemets et retours à la ligne", () => {
    expect(celluleCsv('Robe "midi"; noire')).toBe('"Robe ""midi""; noire"');
    expect(celluleCsv(null)).toBe("");
    expect(celluleCsv(12)).toBe("12");
  });
  it("neutralise une valeur qui ressemble à une formule", () => {
    expect(celluleCsv("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(celluleCsv("@x")).toBe("'@x");
  });
  it("une ligne d'en-tête puis une ligne par pièce, avec BOM", () => {
    const csv = csvDuCatalogue([piece(7, { name: "Pull; bleu" })]);
    expect(csv.startsWith("﻿id;name;category")).toBe(true);
    const lignes = csv.trim().split("\r\n");
    expect(lignes).toHaveLength(2);
    expect(lignes[1].startsWith('7;"Pull; bleu";Hauts')).toBe(true);
    expect(lignes[1].endsWith(";false")).toBe(true);
  });
  it("nom de fichier daté", () => {
    expect(nomDuCsv(new Date(2026, 11, 6))).toBe("capsela-catalogue-2026-12-06.csv");
  });
});
