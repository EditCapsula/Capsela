import { OCCASIONS } from "./data";
import { LONGUEURS } from "./forme";
import { MANCHES } from "./manches";
import { PAL_COULEURS } from "./palCouleurs";
import { STYLE_ID_TO_CATALOG_LABEL } from "./profile";

/**
 * LES VALEURS QUE L'ÉCRAN ADMINISTRATION PROPOSE (01/12/2026, demandé : « pour ne plus être dépendante de toi », page Administration du
 * catalogue). Chaque champ se choisit dans ce que le moteur LIT déjà : les neuf styles du profil (STYLE_ID_TO_CATALOG_LABEL), les quatre
 * saisons de capsule, les occasions de Capsela, les cinq niveaux de formalité (FORMALITE_MAP, vestiaire.ts), les manches, les longueurs,
 * la palette du catalogue. Aucune saisie libre qui casserait une règle sans bruit — sauf le nom et le lien d'affiliation.
 *
 * Une valeur déjà en base que la liste ne connaît pas (« festive », « vacances », un style ancien) n'est JAMAIS effacée : elle reste,
 * affichée à part, et repart telle quelle à l'enregistrement. Fonctions pures, testées.
 */

export const STYLES_CATALOGUE: readonly string[] = Object.values(STYLE_ID_TO_CATALOG_LABEL);
export const SAISONS_CATALOGUE: readonly string[] = ["Printemps", "Été", "Automne", "Hiver"];
export const OCCASIONS_CATALOGUE: readonly { valeur: string; libelle: string }[] = OCCASIONS.map(([cle, libelle]) => ({ valeur: cle, libelle }));
export const FORMALITES_CATALOGUE: readonly { valeur: string; libelle: string }[] = [
  { valeur: "sport", libelle: "Sport" },
  { valeur: "decontracte", libelle: "Décontracté" },
  { valeur: "casual_chic", libelle: "Casual chic" },
  { valeur: "business_casual", libelle: "Business casual" },
  { valeur: "habille", libelle: "Habillé" },
];
export const MANCHES_CATALOGUE = MANCHES;
export const LONGUEURS_CATALOGUE = LONGUEURS;
export const GENRES_CATALOGUE: readonly { valeur: string; libelle: string }[] = [
  { valeur: "femme", libelle: "Femme" },
  { valeur: "homme", libelle: "Homme" },
  { valeur: "unisexe", libelle: "Unisexe" },
];
export const COULEURS_CATALOGUE: readonly { nom: string; hex: string }[] = PAL_COULEURS.map(([nom, hex]) => ({ nom, hex }));

const cle = (s: string) => s.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Une colonne « A, B » en liste, sans vide ni doublon (insensible à la casse et aux accents), dans l'ordre d'origine. */
export function listeDepuisColonne(brut: string | null | undefined): string[] {
  const vus = new Set<string>();
  const out: string[] = [];
  for (const morceau of (brut ?? "").split(",")) {
    const v = morceau.trim();
    if (!v || vus.has(cle(v))) continue;
    vus.add(cle(v));
    out.push(v);
  }
  return out;
}

/**
 * La liste choisie, remise en colonne : les valeurs connues dans l'ordre de `connues` (écrites comme elles), puis les inconnues
 * conservées, dans leur ordre. Vide : null (la colonne revient à « non renseignée »).
 */
export function colonneDepuisListe(choisies: readonly string[], connues: readonly string[]): string | null {
  const cles = new Set(choisies.map(cle));
  const connuesGardees = connues.filter((c) => cles.has(cle(c)));
  const clesConnues = new Set(connues.map(cle));
  const inconnues = choisies.filter((c) => !clesConnues.has(cle(c)));
  const tout = [...connuesGardees, ...inconnues];
  return tout.length ? tout.join(", ") : null;
}

/** Les valeurs d'une colonne que la liste ne connaît pas : conservées, affichées à part. */
export function valeursInconnues(brut: string | null | undefined, connues: readonly string[]): string[] {
  const clesConnues = new Set(connues.map(cle));
  return listeDepuisColonne(brut).filter((v) => !clesConnues.has(cle(v)));
}

/** « Toutes saisons » se lit comme les quatre saisons (parseCapsuleSeasons du chargement fait de même). */
export function saisonsDepuisColonne(brut: string | null | undefined): string[] {
  const liste = listeDepuisColonne(brut);
  if (liste.some((v) => cle(v) === "toutes saisons")) return [...SAISONS_CATALOGUE, ...liste.filter((v) => cle(v) !== "toutes saisons" && !SAISONS_CATALOGUE.some((s) => cle(s) === cle(v)))];
  return liste;
}

/** Ajoute ou retire une valeur d'une liste (comparaison insensible à la casse et aux accents). */
export function basculer(liste: readonly string[], valeur: string): string[] {
  return liste.some((v) => cle(v) === cle(valeur)) ? liste.filter((v) => cle(v) !== cle(valeur)) : [...liste, valeur];
}

/** Un lien d'affiliation acceptable : vide (aucun lien) ou une adresse https. Renvoie la valeur à écrire, ou une erreur à afficher. */
export function lienAffiliationSaisi(brut: string): { ok: true; valeur: string | null } | { ok: false; erreur: string } {
  const v = brut.trim();
  if (!v) return { ok: true, valeur: null };
  try {
    const u = new URL(v);
    if (u.protocol !== "https:") return { ok: false, erreur: "Le lien doit commencer par https://" };
    return { ok: true, valeur: u.toString() };
  } catch {
    return { ok: false, erreur: "Ce lien n'est pas une adresse web valide." };
  }
}

/** Les colonnes que l'écran modifie — et elles seules : le reste de la ligne n'est jamais écrit. */
export const COLONNES_MODIFIABLES = [
  "name",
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
] as const;
export type ColonneModifiable = (typeof COLONNES_MODIFIABLES)[number];
export type ValeursArticle = Record<ColonneModifiable, string | null>;

/** Ce qui change entre deux états : seulement les colonnes modifiables dont la valeur diffère. Vide : rien à enregistrer. */
export function changements(avant: Partial<ValeursArticle>, apres: Partial<ValeursArticle>): Partial<ValeursArticle> {
  const out: Partial<ValeursArticle> = {};
  for (const c of COLONNES_MODIFIABLES) {
    if (!(c in apres)) continue;
    const a = avant[c] ?? null;
    const b = apres[c] ?? null;
    if (a !== b) out[c] = b;
  }
  return out;
}

const LIBELLES_COLONNES: Record<string, string> = {
  name: "Nom",
  genre: "Genre",
  styles: "Styles",
  saison_capsule: "Saisons",
  occasions: "Occasions",
  niveau_formalite: "Formalité",
  manches: "Manches",
  longueur: "Longueur",
  couleur_dominante: "Couleur",
  hex: "Teinte",
  lien_affiliation: "Lien d'affiliation",
  url_image: "Image",
};

/**
 * Une entrée du journal (`journal_catalogue`, avant / après en JSON) lue comme des lignes « Saisons : Été → Été, Automne ». Seules les
 * colonnes nommées ci-dessus sont dites ; les autres (dates techniques, statut d'image) ne sont pas montrées.
 */
export function lignesDuJournal(avant: Record<string, unknown>, apres: Record<string, unknown>): string[] {
  const texte = (v: unknown) => (v === null || v === undefined || v === "" ? "vide" : String(v));
  const out: string[] = [];
  for (const [c, libelle] of Object.entries(LIBELLES_COLONNES)) {
    if (!(c in apres)) continue;
    if (texte(avant[c]) === texte(apres[c])) continue;
    out.push(c === "url_image" ? "Image changée" : `${libelle} : ${texte(avant[c])} → ${texte(apres[c])}`);
  }
  return out;
}
