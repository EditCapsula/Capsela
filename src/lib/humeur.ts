import type { CoupePreferee } from "./preferencesSilhouette";
import { meilleurTirageMorphologique } from "./silhouetteRonde";
import type { ColorimetrieMoteur } from "./colorimetrieMoteur";
import type { Weather } from "./data";
import { formalityOf } from "./attributes";
import { MARGE_PERTINENCE } from "./diversite";
import { computeLookScore, generateOutfitWithFallback, type GeneratedOutfitWithFallback } from "./logic";
import type { DateContext, Item, OccasionKey, WorkMode } from "./types";

/*
 * « UNE DERNIÈRE PRÉFÉRENCE ? » (07/10/2026, refonte du parcours Planifier). L'humeur d'un événement — confort, plus habillé,
 * glamour, décontracté, léger et ventilé (04/11/2026) — n'est PAS un style du profil : elle ne se mémorise pas et ne change rien à
 * ce que le moteur autorise. Elle ne fait que DÉPARTAGER, tout en bas de la hiérarchie, des tenues que le moteur
 * a déjà jugées compatibles (météo, occasion, formalité, règles) et dont le score est proche — le même schéma que la
 * diversité (diversite.ts).
 *
 * Elle ne lit que des attributs DÉCLARÉS des pièces (formalité, catégorie, matière, coupe, type de chaussure, intensité
 * de couleur) : aucune logique sur la personne, sa morphologie, son âge ou son genre. « Féminine » désigne des pièces
 * (robe, jupe, matières fluides, chaussures à talon ou plates fines), pas une personne.
 *
 * Plafond du bonus : BONUS_HUMEUR_MAX, strictement sous MARGE_PERTINENCE — une tenue nettement moins bien notée ne peut
 * jamais passer devant sur la seule humeur.
 */

export type Humeur = "elegant" | "feminin" | "decontracte" | "audacieux" | "confortable" | "leger";

/**
 * TOUTES les préférences connues, pour lire celles déjà enregistrées (planifier.ts) et les nommer. Le 04/11/2026 (brief « Évolution du
 * parcours de planification ») : « Élégant » est devenu « Plus habillé », « Féminin » « Glamour », « Confortable » « Confort » — mêmes clés,
 * mêmes règles, les plans déjà gardés restent lisibles ; « Léger et ventilé » est ajouté ; « Audacieux » n'est plus proposé (HUMEURS_PROPOSEES)
 * mais garde son libellé pour les plans qui l'avaient.
 */
export const HUMEURS: { key: Humeur; label: string }[] = [
  { key: "confortable", label: "Confort" },
  { key: "elegant", label: "Plus habillé" },
  { key: "feminin", label: "Glamour" },
  { key: "decontracte", label: "Décontracté" },
  { key: "leger", label: "Léger et ventilé" },
  { key: "audacieux", label: "Audacieux(se)" },
];

/** Les préférences proposées (« Ton envie », sur la page de l'occasion depuis le 23/11/2026), dans cet ordre (brief du 04/11/2026). */
const HUMEURS_PROPOSEES: readonly Humeur[] = ["confortable", "elegant", "feminin", "decontracte", "leger"];

/**
 * « LÉGER ET VENTILÉ » PAR LE FROID (23/11/2026, signalé : « rave », 5° et pluie, aucune différence ; arbitré : ne plus l'appliquer).
 * Ses pièces repères (lin, manches courtes, chaussures ouvertes) sont écartées par les règles du moteur sous 15° et sous la pluie :
 * l'envie ne départageait rien et s'affichait quand même. Sous ce seuil, elle n'est plus retenue — ni par le moteur, ni à l'écran, ni
 * dans le plan gardé. 15° : le seuil des chaussures d'été (SEUIL_CHAUSSURES_D_ETE, logic.ts). Une température inconnue ne retire rien.
 * ARBITRAGE ÉDITORIAL limité à cette envie.
 */
export const SEUIL_ENVIE_LEGERE = 15;
export function envieRetenue(h: Humeur | null | undefined, temp: number | null | undefined): Humeur | null {
  if (!h) return null;
  return h === "leger" && typeof temp === "number" && Number.isFinite(temp) && temp < SEUIL_ENVIE_LEGERE ? null : h;
}

/** Les envies retenues d'une liste (envieRetenue appliquée à chacune). */
export function enviesRetenues(hs: readonly Humeur[] | null | undefined, temp: number | null | undefined): Humeur[] {
  return (hs ?? []).map((h) => envieRetenue(h, temp)).filter((h): h is Humeur => h !== null);
}

/**
 * PLUSIEURS ENVIES (01/12/2026, demandé : « est-il possible de choisir plusieurs préférences ? »). Elles se cumulent : la tenue retenue est
 * celle qui répond le mieux à leur ensemble (la moyenne de leurs affinités, affiniteHumeurs), sous le même plafond BONUS_HUMEUR_MAX —
 * plusieurs envies ne pèsent jamais plus qu'une seule.
 *
 * DEUX ENVIES CONTRAIRES (arbitré le 01/12/2026 par la propriétaire : « Si plus habillé est sélectionné, décontracté peut être non
 * sélectionnable ? Et inversement. Il faudra désélectionner l'un pour pouvoir sélectionner l'autre ») : « Plus habillé » (formalité 3 et
 * plus) et « Décontracté » (formalité 1 et moins) s'annuleraient. L'une choisie, l'autre n'est pas sélectionnable.
 */
export const ENVIES_CONTRAIRES: readonly (readonly [Humeur, Humeur])[] = [["elegant", "decontracte"]];

/** L'envie `h` est-elle bloquée par une envie contraire déjà choisie ? */
export function envieBloquee(h: Humeur, choisies: readonly Humeur[]): boolean {
  return ENVIES_CONTRAIRES.some(([a, b]) => (h === a && choisies.includes(b)) || (h === b && choisies.includes(a)));
}

/** Choisir ou retirer une envie. Une envie bloquée ne s'ajoute pas : il faut d'abord retirer sa contraire. L'ordre du choix est gardé. */
export function basculerEnvie(choisies: readonly Humeur[], h: Humeur): Humeur[] {
  if (choisies.includes(h)) return choisies.filter((x) => x !== h);
  if (envieBloquee(h, choisies)) return [...choisies];
  return [...choisies, h];
}

/** Les envies, nommées et jointes pour l'affichage (« Confort · Léger et ventilé »). */
export function libelleEnvies(hs: readonly Humeur[], gender: "femme" | "homme" | null | undefined): string {
  return hs.map((h) => libelleHumeur(h, gender)).join(" · ");
}

export const LIBELLE_HUMEUR: Record<Humeur, string> = Object.fromEntries(HUMEURS.map((h) => [h.key, h.label])) as Record<Humeur, string>;

/**
 * LES CHOIX ET LEURS MOTS SELON LE GENRE DÉCLARÉ DU PROFIL (12/10/2026, signalé : « cette étape ne marche pas pour les hommes »). « Glamour »
 * (ex-« Féminin », 04/11/2026, demandé : « ne l'affiche pas pour les hommes ») n'est jamais proposé à un profil homme : ses pièces repères (robe,
 * jupe, soie, talons) n'y existent pas, la préférence n'y départagerait rien. Les autres libellés sont désormais invariables ; seul
 * « Audacieux », qui n'est plus proposé, garde ses accords pour les plans anciens. C'est le genre DÉCLARÉ qui décide — aucune déduction.
 */
const ACCORDS: Record<"homme" | "femme", Partial<Record<Humeur, string>>> = {
  homme: { audacieux: "Audacieux" },
  femme: { audacieux: "Audacieuse" },
};

export function libelleHumeur(h: Humeur, gender: "femme" | "homme" | null | undefined): string {
  return (gender ? ACCORDS[gender][h] : undefined) ?? LIBELLE_HUMEUR[h];
}

export function humeursProposees(gender: "femme" | "homme" | null | undefined): { key: Humeur; label: string }[] {
  return HUMEURS_PROPOSEES.filter((k) => !(gender === "homme" && k === "feminin")).map((key) => ({ key, label: libelleHumeur(key, gender) }));
}

export const BONUS_HUMEUR_MAX = 6;
/** Tirages du moteur départagés par l'humeur — moins que la diversité : la latence se paie à chaque « Une autre tenue ». */
export const CANDIDATS_HUMEUR = 10;

const ACCESSOIRES = new Set(["accessoire", "bijou", "sac"]);
const CHAUSSURES_FEMININES = new Set(["Escarpins", "Sandales à talons", "Slingbacks", "Ballerines"]);
const CHAUSSURES_CONFORT = new Set(["Baskets", "Ballerines", "Mocassins", "Espadrilles", "Mules", "Sandales"]);
const MATIERES_FLUIDES = new Set(["Soie", "Viscose"]);
const MATIERES_DOUCES = new Set(["Coton", "Lin", "Laine", "Cachemire"]);
/** « Léger et ventilé » (04/11/2026, règle présentée et validée) : matières qui respirent, et chaussures ouvertes. */
const MATIERES_LEGERES = new Set(["Lin", "Coton", "Viscose", "Soie"]);
const CHAUSSURES_OUVERTES = new Set(["Sandales", "Espadrilles", "Mules"]);

/** Saturation HSL d'une teinte hex, 0 à 1 — une pièce neutre (gris, noir, blanc, beige) vaut près de 0. */
function saturation(hex: string): number {
  const h = hex.replace("#", "");
  if (h.length !== 6) return 0;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return 0;
  const l = (max + min) / 2;
  return (max - min) / (1 - Math.abs(2 * l - 1));
}

function convient(p: Item, h: Humeur): boolean {
  switch (h) {
    case "elegant":
      return formalityOf(p) >= 3;
    case "feminin":
      return (
        p.cat === "robe" ||
        p.cat === "jupe" ||
        (p.matiere != null && MATIERES_FLUIDES.has(p.matiere)) ||
        (p.shoeType != null && CHAUSSURES_FEMININES.has(p.shoeType))
      );
    case "decontracte":
      return formalityOf(p) <= 1;
    case "audacieux":
      return p.intensiteCouleur === "intense" || p.intensiteCouleur === "lumineuse" || saturation(p.hex) >= 0.55;
    case "leger":
      return (
        (p.matiere != null && MATIERES_LEGERES.has(p.matiere)) ||
        p.manches === "sans" ||
        p.manches === "courtes" ||
        p.cat === "short" ||
        (p.shoeType != null && CHAUSSURES_OUVERTES.has(p.shoeType))
      );
    case "confortable":
      return (
        p.coupe === "Ample" ||
        (p.shoeType != null && CHAUSSURES_CONFORT.has(p.shoeType)) ||
        (p.matiere != null && MATIERES_DOUCES.has(p.matiere))
      );
  }
}

/** La part des pièces de la tenue (accessoires, sacs et bijoux exclus) qui répondent à l'humeur, de 0 à 1. */
export function affiniteHumeur(pieces: Item[], h: Humeur): number {
  const cles = pieces.filter((p) => !ACCESSOIRES.has(p.cat));
  if (!cles.length) return 0;
  return cles.filter((p) => convient(p, h)).length / cles.length;
}

/** L'affinité moyenne d'une tenue avec plusieurs envies, de 0 à 1 (aucune envie : 0). */
export function affiniteHumeurs(pieces: Item[], hs: readonly Humeur[]): number {
  if (!hs.length) return 0;
  return hs.reduce((somme, h) => somme + affiniteHumeur(pieces, h), 0) / hs.length;
}

export interface CandidatHumeur {
  ids: number[];
  score: number;
}

/**
 * Parmi des tenues déjà compatibles, l'index de celle qui maximise score + bonus d'humeur, entre les assez pertinentes
 * (à `MARGE_PERTINENCE` du meilleur score). Égalité : la première générée — sans signal, le tirage d'origine.
 */
export function choisirParHumeur(candidats: CandidatHumeur[], pool: Item[], humeur: Humeur | readonly Humeur[]): number {
  if (!candidats.length) return -1;
  const envies: readonly Humeur[] = typeof humeur === "string" ? [humeur] : humeur;
  const meilleur = Math.max(...candidats.map((c) => c.score));
  let index = 0;
  let final = -Infinity;
  candidats.forEach((c, i) => {
    if (c.score < meilleur - MARGE_PERTINENCE) return;
    const pieces = c.ids.map((id) => pool.find((x) => x.id === id)).filter((x): x is Item => Boolean(x));
    const f = c.score + BONUS_HUMEUR_MAX * affiniteHumeurs(pieces, envies);
    if (f > final) {
      final = f;
      index = i;
    }
  });
  return index;
}

export interface ParametresHumeur {
  pool: Item[];
  weather: Weather;
  occasion: OccasionKey;
  workMode: WorkMode;
  dateContext: DateContext;
  preferredHexes: string[];
  gender: "femme" | "homme" | null;
  morphology: string | null;
  colorimetrie?: ColorimetrieMoteur | null;
  /** Les coupes préférées du profil (16/11/2026, R-S31, coupesPieces.ts) : sans effet tant que la règle n'est pas allumée. */
  coupesPreferees?: readonly CoupePreferee[] | null;
  /** Les envies choisies (plusieurs depuis le 01/12/2026) ; vide : aucune. */
  humeurs: readonly Humeur[];
  /** Soirée habillée (soireeHabillee, occasions.ts) : le palier 4 de l'occasion « soiree ». Sans effet pour les autres occasions. */
  soireeHabillee?: boolean;
  /** Une fête en intérieur (édition fêtes, 11/12/2026) : des sandales à talons noires restent possibles l'hiver. */
  interieurFestif?: boolean;
}

/** Le moteur unique (generateOutfitWithFallback), tiré plusieurs fois quand une humeur est choisie ; sinon un seul tirage, inchangé. */
export function genererTenueHumeur(p: ParametresHumeur): GeneratedOutfitWithFallback {
  const tirer = () =>
    generateOutfitWithFallback(p.pool, p.weather, p.occasion, p.workMode, p.dateContext, p.preferredHexes, p.gender, undefined, undefined, p.colorimetrie, p.soireeHabillee, p.interieurFestif);
  // Sans humeur, un tirage — ou, pour une silhouette ronde, le meilleur de quelques tirages (meilleurTirageMorphologique, 15/11/2026).
  if (!p.humeurs.length) return meilleurTirageMorphologique(tirer, p.pool, p.morphology, undefined, undefined, p.coupesPreferees);
  const premier = tirer();
  if (premier.noCompleteOutfit) return premier;
  const resultats: GeneratedOutfitWithFallback[] = [premier];
  for (let i = 1; i < CANDIDATS_HUMEUR; i++) {
    const r = tirer();
    if (!r.noCompleteOutfit && !resultats.some((x) => x.ids.length === r.ids.length && x.ids.every((id) => r.ids.includes(id)))) resultats.push(r);
  }
  const notes: CandidatHumeur[] = resultats.map((r) => {
    const pieces = r.ids.map((id) => p.pool.find((x) => x.id === id)).filter((x): x is Item => Boolean(x));
    const { score } = computeLookScore(pieces, p.occasion, p.preferredHexes, p.morphology, new Set(), p.weather, p.workMode, p.dateContext, p.pool, p.colorimetrie, undefined, undefined, p.coupesPreferees);
    return { ids: r.ids, score };
  });
  return resultats[Math.max(0, choisirParHumeur(notes, p.pool, p.humeurs))];
}
