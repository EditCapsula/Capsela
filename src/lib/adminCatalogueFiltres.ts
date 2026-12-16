import type { ArticleAdmin } from "./adminCatalogue";
import { listeDepuisColonne, saisonsDepuisColonne } from "./adminCatalogueValeurs";

/**
 * LES FILTRES ET L'EXPORT DU CATALOGUE (16/12/2026, lot 2 de l'administration, docs/administration-refonte.md ; demandé : « commence
 * par les filtres et l'export CSV »). Le module Pièces ne cherchait que par nom ou par numéro, 30 résultats au plus. Il lit désormais
 * tout le catalogue (gelées comprises, pour les voir) et le filtre sur l'appareil : catégorie, genre, style, saison, occasion,
 * formalité, image, lien partenaire, état. L'export CSV reprend exactement la liste filtrée, colonnes de la base telles qu'elles sont.
 *
 * Lecture seule : rien ici n'écrit dans le catalogue. Fonctions pures, testées.
 */

export interface ArticleCatalogue extends ArticleAdmin {
  frozen: boolean | null;
}

export interface FiltresCatalogue {
  texte: string;
  categorie: string;
  genre: string;
  style: string;
  saison: string;
  occasion: string;
  formalite: string;
  image: "" | "avec" | "sans";
  lien: "" | "avec" | "sans";
  etat: "" | "actives" | "gelees";
}

export const FILTRES_VIDES: FiltresCatalogue = {
  texte: "",
  categorie: "",
  genre: "",
  style: "",
  saison: "",
  occasion: "",
  formalite: "",
  image: "",
  lien: "",
  etat: "",
};

const cle = (s: string) => s.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const contient = (colonne: string | null, valeur: string) => listeDepuisColonne(colonne).some((v) => cle(v) === cle(valeur));
const aUneImage = (a: ArticleAdmin) => Boolean(a.url_image || a.affiliate_image_url);

/** Nombre de filtres choisis (le texte compte pour un). */
export function nombreDeFiltres(f: FiltresCatalogue): number {
  return (Object.keys(f) as (keyof FiltresCatalogue)[]).filter((k) => f[k].trim() !== "").length;
}

/** Les pièces qui passent tous les filtres choisis, triées par numéro. */
export function filtrerCatalogue(pieces: readonly ArticleCatalogue[], f: FiltresCatalogue): ArticleCatalogue[] {
  const t = cle(f.texte);
  const parNumero = /^\d+$/.test(t);
  return pieces
    .filter((a) => {
      if (t && !(parNumero ? String(a.id) === t : cle(a.name ?? "").includes(t))) return false;
      if (f.categorie && (a.category ?? "") !== f.categorie) return false;
      if (f.genre && (a.genre ?? "") !== f.genre) return false;
      if (f.style && !contient(a.styles, f.style)) return false;
      if (f.saison && !saisonsDepuisColonne(a.saison_capsule).some((s) => cle(s) === cle(f.saison))) return false;
      if (f.occasion && !contient(a.occasions, f.occasion)) return false;
      if (f.formalite && (a.niveau_formalite ?? "") !== f.formalite) return false;
      if (f.image === "avec" && !aUneImage(a)) return false;
      if (f.image === "sans" && aUneImage(a)) return false;
      if (f.lien === "avec" && !a.lien_affiliation) return false;
      if (f.lien === "sans" && a.lien_affiliation) return false;
      if (f.etat === "actives" && a.frozen === true) return false;
      if (f.etat === "gelees" && a.frozen !== true) return false;
      return true;
    })
    .sort((x, y) => x.id - y.id);
}

/** Les catégories réellement présentes dans le catalogue lu (aucune valeur inventée), dans l'ordre alphabétique. */
export function categoriesPresentes(pieces: readonly ArticleCatalogue[]): string[] {
  return [...new Set(pieces.map((a) => a.category).filter((c): c is string => Boolean(c)))].sort((a, b) => a.localeCompare(b, "fr"));
}

export const COLONNES_CSV = [
  "id",
  "name",
  "category",
  "sous_type",
  "genre",
  "styles",
  "saison_capsule",
  "occasions",
  "niveau_formalite",
  "manches",
  "longueur",
  "couleur_dominante",
  "hex",
  "lien_affiliation",
  "url_image",
  "affiliate_image_url",
  "frozen",
] as const satisfies readonly (keyof ArticleCatalogue)[];

/**
 * Une cellule CSV. Les guillemets sont doublés ; une valeur qui commence par = + - @ est précédée d'une apostrophe, pour qu'un tableur
 * ne la lise jamais comme une formule (un nom ou un lien partenaire vient de l'extérieur).
 */
export function celluleCsv(valeur: unknown): string {
  if (valeur === null || valeur === undefined) return "";
  let s = String(valeur);
  if (typeof valeur !== "number" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * Le CSV des pièces : séparateur point-virgule et marque d'ordre des octets UTF-8, ce qu'attend Excel en français pour lire les
 * accents et les colonnes sans réglage. Une ligne par pièce, dans l'ordre reçu.
 */
export function csvDuCatalogue(pieces: readonly ArticleCatalogue[]): string {
  const lignes = [COLONNES_CSV.join(";"), ...pieces.map((a) => COLONNES_CSV.map((c) => celluleCsv(a[c])).join(";"))];
  return "﻿" + lignes.join("\r\n") + "\r\n";
}

/** Le nom du fichier exporté, daté du jour : capsela-catalogue-2026-12-16.csv. */
export function nomDuCsv(maintenant = new Date()): string {
  const d = `${maintenant.getFullYear()}-${String(maintenant.getMonth() + 1).padStart(2, "0")}-${String(maintenant.getDate()).padStart(2, "0")}`;
  return `capsela-catalogue-${d}.csv`;
}
