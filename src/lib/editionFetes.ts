import type { Weather } from "./data";
import type { CoupePreferee } from "./preferencesSilhouette";
import type { ColorimetrieMoteur } from "./colorimetrieMoteur";
import type { DateContext, Item, OccasionKey, WorkMode } from "./types";
import { computeLookScore, isCompleteOutfit } from "./logic";
import { genererTenueHumeur } from "./humeur";
import { estDansLUnivers } from "./univers";
import { styleFit } from "./capsule";
import { STYLE_ID_TO_CATALOG_LABEL, type StyleId } from "./profile";
import { aTraduire } from "./langue";

/*
 * L'ÉDITION FÊTES — « LES FÊTES, À TON IMAGE » (10/12/2026, brief de la propriétaire ; docs/edition-fetes.md). Elle remplace le premier
 * « coin des fêtes » (réveillon et Nouvel An, livré le même jour) : quatre occasions, trois ambiances, la question du pull de Noël.
 *
 * UN SEUL MOTEUR (CLAUDE.md). Chaque tenue est un tirage de genererTenueHumeur → generateOutfitWithFallback, avec l'occasion du moteur
 * que l'arbitrage du 10/12/2026 a fixée pour chaque occasion de l'édition. Ce module ne fait que :
 *   1. composer le pool : le pool de planification (dressing + capsule) plus les pièces de fête du catalogue du style ;
 *   2. départager des tenues que le moteur a déjà produites : sa note (computeLookScore, qui porte la morphologie déclarée, les coupes
 *      préférées et la colorimétrie) plus des bonus d'ambiance et de pull de Noël, moins une pénalité au-delà d'UNE pièce forte.
 * Aucune contrainte du moteur n'est remplacée, aucune pièce n'est interdite à une morphologie (le brief, point 7).
 *
 * L'AMBIANCE ET L'INTENSITÉ d'une pièce se lisent sur son nom, son sous-type et sa matière (comme les autres familles de pièces) :
 * aucune colonne nouvelle.
 */

// ── La période ───────────────────────────────────────────────────────────────

/**
 * L'INTERRUPTEUR DE L'ÉDITION : la mettre à false la retire partout (carte de l'accueil, écran, annonce du centre de notifications),
 * sans toucher aux looks enregistrés, qui restent des looks ordinaires. Éteinte le 01/01/2027 à la demande de la propriétaire
 * (« Tu peux retirer l'édition de fêtes »), avant la fin de sa période. La remettre à true la rouvre du 1er décembre au 2 janvier.
 */
export const EDITION_FETES_ACTIVE = false;

/** La période de l'édition : du 1er décembre au 2 janvier inclus, à la date LOCALE de l'appareil (le brief : « temporaire »). */
export function periodeEditionFetes(date: Date): boolean {
  const mois = date.getMonth();
  return mois === 11 || (mois === 0 && date.getDate() <= 2);
}

/** Ouverte si l'interrupteur est allumé et la date dans la période. */
export function editionFetesOuverte(date: Date): boolean {
  return EDITION_FETES_ACTIVE && periodeEditionFetes(date);
}

// ── Les occasions ────────────────────────────────────────────────────────────

export type CleOccasionFete = "repas_noel" | "nouvel_an" | "soiree_fetes" | "brunch";

export interface OccasionFete {
  cle: CleOccasionFete;
  titre: string;
  titreItalique: string;
  phrase: string;
  /** L'occasion du moteur (arbitrage du 10/12/2026). */
  occasion: OccasionKey;
  /** Le palier habillé de la soirée (formalité 4). Pour la soirée de fêtes, seulement avec l'ambiance « Touche festive ». */
  habillee: boolean | "si_festive";
  /** Le jour fixe de l'évènement (« MM-JJ »), affiché sur la page Tenue et prérempli dans Planifier ; absent : pas de date fixe. */
  jourFixe?: string;
}

export const OCCASIONS_FETES: readonly OccasionFete[] = [
  {
    cle: "repas_noel",
    titre: aTraduire("Repas"),
    titreItalique: aTraduire("de Noël"),
    phrase: aTraduire("Élégant, confortable et convivial, pour rester à table longtemps."),
    occasion: "soiree",
    habillee: false,
    jourFixe: "12-24",
  },
  {
    cle: "nouvel_an",
    titre: aTraduire("Réveillon"),
    titreItalique: aTraduire("du Nouvel An"),
    phrase: aTraduire("Plus sophistiqué, sans imposer le glamour."),
    occasion: "soiree",
    habillee: true,
    jourFixe: "12-31",
  },
  {
    cle: "soiree_fetes",
    titre: aTraduire("Une soirée"),
    titreItalique: aTraduire("de fêtes"),
    phrase: aTraduire("Chic, décontractée ou festive, selon ton envie."),
    occasion: "soiree",
    habillee: "si_festive",
  },
  {
    cle: "brunch",
    titre: aTraduire("Brunch"),
    titreItalique: aTraduire("et retrouvailles"),
    phrase: aTraduire("Chaleureux, soigné et confortable."),
    occasion: "quotidien",
    habillee: false,
    // Le brunch de Noël, le 25 décembre (10/12/2026, précisé par la propriétaire).
    jourFixe: "12-25",
  },
];

/**
 * Le jour de l'évènement (AAAA-MM-JJ) vu depuis `aujourdhui` : celui de décembre de la saison en cours (en janvier, celui de l'année
 * d'avant), null s'il est déjà passé ou si l'occasion n'a pas de date fixe. Pure.
 */
export function jourDeLOccasion(o: OccasionFete, aujourdhui: Date): string | null {
  if (!o.jourFixe) return null;
  const annee = aujourdhui.getMonth() === 0 ? aujourdhui.getFullYear() - 1 : aujourdhui.getFullYear();
  const jour = `${annee}-${o.jourFixe}`;
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return jour >= iso(aujourdhui) ? jour : null;
}

// ── Les ambiances ────────────────────────────────────────────────────────────

export type CleAmbiance = "elegance" | "festive" | "noel";

export interface AmbianceFete {
  cle: CleAmbiance;
  titre: string;
  phrase: string;
}

/** Les trois ambiances, sans hiérarchie (le brief, point 4) : toutes accessibles, aucune par défaut imposée. */
export const AMBIANCES_FETES: readonly AmbianceFete[] = [
  { cle: "elegance", titre: aTraduire("Élégance des fêtes"), phrase: aTraduire("Velours, satin, maille raffinée") },
  { cle: "festive", titre: aTraduire("Touche festive"), phrase: aTraduire("Une pièce qui brille, le reste sobre") },
  { cle: "noel", titre: aTraduire("Esprit de Noël"), phrase: aTraduire("Jacquard, flocons, couleurs de Noël") },
];

export type ChoixPullNoel = "sans" | "discret" | "a_fond";

export const CHOIX_PULL_NOEL: readonly { cle: ChoixPullNoel; libelle: string }[] = [
  { cle: "sans", libelle: aTraduire("Sans pull de Noël") },
  { cle: "discret", libelle: aTraduire("Oui, mais discret") },
  { cle: "a_fond", libelle: aTraduire("Oui, à fond !") },
];

// ── Lire une pièce ───────────────────────────────────────────────────────────

type PieceLue = Pick<Item, "name" | "subtype" | "matiere" | "color"> & { matiereBrute?: string; statement?: boolean };

// La matière BRUTE du catalogue d'abord (matiereBrute, vestiaire.ts) : la matière normalisée réduit « Velours côtelé » à « Velours ».
const texte = (it: PieceLue): string =>
  `${it.subtype ?? ""} ${it.name || ""} ${it.matiereBrute ?? ""} ${it.matiere ?? ""}`.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Pas des pièces de fête malgré leur matière (mesuré le 10/12/2026) : le velours côtelé, matière de jour, et les chaussons. */
const PAS_DE_FETE = /cotele|chausson/;

/** Les mots de chaque ambiance (docs/edition-fetes.md, tableau du catalogue). */
const ELEGANCE = /velours|satin|cachemire|tweed|soie|lavalliere/;
const FESTIVE = /sequin|paillet|\blame\b|metallis|strass|lurex|dentelle|scintill/;
/** Esprit de Noël discret : les motifs d'hiver sans personnage. */
const NOEL_DISCRET = /jacquard|flocon|tartan|fair isle/;
/** Esprit de Noël « à fond » : le vrai pull de Noël, à motifs amusants. */
const NOEL_A_FOND = /pull de noel|renne|bonhomme de neige|sapin/;

export function ambiancesDeLaPiece(it: PieceLue): CleAmbiance[] {
  const t = texte(it);
  if (PAS_DE_FETE.test(t)) return [];
  const out: CleAmbiance[] = [];
  if (ELEGANCE.test(t)) out.push("elegance");
  if (FESTIVE.test(t)) out.push("festive");
  if (NOEL_DISCRET.test(t) || NOEL_A_FOND.test(t)) out.push("noel");
  return out;
}

export const estPieceDeFete = (it: PieceLue): boolean => ambiancesDeLaPiece(it).length > 0;
export const estPullDeNoelAFond = (it: PieceLue): boolean => NOEL_A_FOND.test(texte(it));
export const estMotifDiscret = (it: PieceLue): boolean => NOEL_DISCRET.test(texte(it)) && !estPullDeNoelAFond(it);

/** Une pièce forte (le brief, point 8) : ce qui brille, le pull de Noël à fond, ou une pièce déclarée « statement » au catalogue. */
export function estPieceForte(it: PieceLue): boolean {
  // Des chaussettes à paillettes ou en lurex (11/12/2026) : une touche, jamais la pièce forte de la tenue.
  if (/chaussette|mi-bas/i.test(it.name ?? "")) return false;
  const t = texte(it);
  if (PAS_DE_FETE.test(t)) return false;
  return FESTIVE.test(t) || NOEL_A_FOND.test(t) || it.statement === true;
}

// ── Le pool ──────────────────────────────────────────────────────────────────

const libellesDe = (styles: readonly string[]): string[] => styles.map((s) => STYLE_ID_TO_CATALOG_LABEL[s as StyleId]).filter(Boolean);

/**
 * Les pièces de fête du catalogue proposées : de l'univers déclaré (estDansLUnivers) et d'un des styles du profil. Pour « Oui, à
 * fond ! », un style sans pull de Noël reçoit ceux de son genre (proposé le 10/12/2026, docs/edition-fetes.md : six styles n'en ont
 * pas au catalogue) — l'option ne reste ainsi jamais sans effet. Sans style au profil : aucune.
 */
export function piecesDeFete(catalogue: readonly Item[], genre: "femme" | "homme" | null, styles: readonly string[], pull: ChoixPullNoel | null): Item[] {
  const libelles = libellesDe(styles);
  if (!libelles.length) return [];
  const univers = catalogue.filter((it) => estPieceDeFete(it) && estDansLUnivers(it, genre));
  const duStyle = univers.filter((it) => libelles.some((l) => styleFit(it, l)));
  let pieces = duStyle;
  if (pull === "a_fond" && !duStyle.some(estPullDeNoelAFond)) pieces = [...duStyle, ...univers.filter(estPullDeNoelAFond)];
  // Sans pull de Noël, ou discret : aucun vrai pull de Noël n'entre par l'édition (ceux du dressing restent, c'est le sien).
  if (pull === "sans" || pull === "discret") pieces = pieces.filter((it) => !estPullDeNoelAFond(it));
  return pieces;
}

/**
 * « OUI, À FOND ! » N'EST PROPOSÉ QUE S'IL EXISTE UN VRAI PULL DE NOËL (11/12/2026, demandé : « retire oui à fond si aucun pull de
 * Noël ») : un pull à motifs amusants (rennes, sapin, bonhomme de neige) dans le dressing, ou dans le catalogue de l'univers déclaré —
 * ceux que piecesDeFete ferait entrer. Sans lui, la réponse ne changeait rien aux looks. Pure, testée.
 */
export function pullDeNoelAFondDisponible(dressing: readonly Item[], catalogue: readonly Item[], genre: "femme" | "homme" | null): boolean {
  const aFond = (it: Item) => it.cat === "pull" && estPullDeNoelAFond(it);
  return dressing.some(aFond) || catalogue.some((it) => aFond(it) && estPieceDeFete(it) && estDansLUnivers(it, genre));
}

/**
 * Le pool d'une occasion : le pool de planification, plus les pièces de fête qui n'y sont pas déjà, SANS MANTEAU (10/12/2026,
 * demandé : « je n'ai pas besoin de manteau dans ces tenues de fêtes ») — la page Tenue d'un évènement ne propose pas non plus de
 * pièce pour l'extérieur.
 */
export function poolDeFete(poolDeBase: readonly Item[], fete: readonly Item[], pull: ChoixPullNoel | null = null): Item[] {
  const ids = new Set(poolDeBase.map((p) => p.id));
  return [...poolDeBase, ...fete.filter((p) => !ids.has(p.id))].filter((p) => p.cat !== "manteau" && pullPermis(p, pull));
}

/**
 * UN PULL DE NOËL : une maille (catégorie pull) à motif de Noël, discret (jacquard, flocons, tartan, Fair Isle) ou à fond (rennes,
 * sapin, bonhomme de neige). Pure, testée.
 */
export const estPullDeNoel = (it: PieceLue & { cat?: string }): boolean => it.cat === "pull" && (estPullDeNoelAFond(it) || estMotifDiscret(it));

/**
 * CE QUE LE CHOIX DU PULL INTERDIT DANS TOUT LE POOL (11/12/2026, signalé : « si je choisis pas de pull de Noël je ne dois pas en voir
 * un ») — le dressing et la capsule compris, pas seulement les pièces de l'édition : « Sans pull de Noël » écarte tout pull de Noël,
 * même discret ; « Oui, mais discret » écarte les pulls de Noël à fond. Sans réponse, rien n'est écarté. Pure, testée.
 */
export function pullPermis(it: PieceLue & { cat?: string }, pull: ChoixPullNoel | null): boolean {
  if (pull === "sans") return !estPullDeNoel(it);
  if (pull === "discret") return !(it.cat === "pull" && estPullDeNoelAFond(it));
  return true;
}

// ── Le nom d'un look ─────────────────────────────────────────────────────────

/**
 * LE NOM D'UN LOOK DE L'ÉDITION (11/12/2026, demandé à la place de « Look 1, 2, 3 » ; arbitré : le CARACTÈRE seul, sans le moment de la
 * fête). Le nom dit ce qui caractérise vraiment le look, lu sur ses pièces — nom, sous-type, matière, couleur — jamais inventé : « En
 * velours » n'apparaît que si une pièce l'est. Les caractères, dans l'ordre (le premier qui s'applique nomme le look) ; sinon l'ambiance.
 */
const CARACTERES: readonly { nom: string; vrai: (pieces: readonly Item[]) => boolean }[] = [
  { nom: aTraduire("À paillettes"), vrai: (ps) => ps.some((p) => /sequin|paillet|\blame\b|strass|lurex/.test(texte(p))) },
  { nom: aTraduire("En velours"), vrai: (ps) => ps.some((p) => /velours/.test(texte(p)) && !PAS_DE_FETE.test(texte(p))) },
  { nom: aTraduire("En satin"), vrai: (ps) => ps.some((p) => /satin/.test(texte(p))) },
  { nom: aTraduire("En soie"), vrai: (ps) => ps.some((p) => /\bsoie\b/.test(texte(p))) },
  { nom: aTraduire("En dentelle"), vrai: (ps) => ps.some((p) => /dentelle/.test(texte(p))) },
  { nom: aTraduire("Pull de Noël"), vrai: (ps) => ps.some((p) => p.cat === "pull" && estPullDeNoelAFond(p)) },
  { nom: aTraduire("En jacquard"), vrai: (ps) => ps.some((p) => NOEL_DISCRET.test(texte(p))) },
  { nom: aTraduire("En tweed"), vrai: (ps) => ps.some((p) => /tweed/.test(texte(p))) },
  { nom: aTraduire("En cachemire"), vrai: (ps) => ps.some((p) => /cachemire/.test(texte(p))) },
  {
    nom: aTraduire("Tout en noir"),
    // Les vêtements, chaussures et sac : un bijou doré ne défait pas un look tout en noir.
    vrai: (ps) => {
      const portes = ps.filter((p) => p.cat !== "bijou" && p.cat !== "accessoire");
      return portes.length > 0 && portes.every((p) => /noir/i.test(p.color ?? ""));
    },
  },
  { nom: aTraduire("En rouge"), vrai: (ps) => ps.some((p) => /rouge/i.test(p.color ?? "")) },
  { nom: aTraduire("En bordeaux"), vrai: (ps) => ps.some((p) => /bordeaux/i.test(p.color ?? "")) },
  { nom: aTraduire("En vert"), vrai: (ps) => ps.some((p) => /vert|sapin|emeraude|émeraude/i.test(p.color ?? "")) },
  // Ajoutés au rendu (même jour) : sur un catalogue peu décrit, trois looks finissaient en « Chic », « Chic 2 », « Chic 3 ». D'autres
  // couleurs, puis la pièce principale — toujours lues sur les pièces — avant l'ambiance et le numéro.
  { nom: aTraduire("En blanc"), vrai: (ps) => ps.some((p) => p.cat !== "bijou" && /blanc|creme|crème|ivoire|ecru|écru/i.test(p.color ?? "")) },
  { nom: aTraduire("En bleu"), vrai: (ps) => ps.some((p) => /bleu|marine/i.test(p.color ?? "")) },
  { nom: aTraduire("En camel"), vrai: (ps) => ps.some((p) => /camel|cognac|caramel/i.test(p.color ?? "")) },
  { nom: aTraduire("En gris"), vrai: (ps) => ps.some((p) => /gris|anthracite/i.test(p.color ?? "")) },
  { nom: aTraduire("En robe"), vrai: (ps) => ps.some((p) => p.cat === "robe") },
  { nom: aTraduire("En jupe"), vrai: (ps) => ps.some((p) => p.cat === "jupe") },
  { nom: aTraduire("En combinaison"), vrai: (ps) => ps.some((p) => p.cat === "combinaison") },
  { nom: aTraduire("En pantalon"), vrai: (ps) => ps.some((p) => p.cat === "pantalon" || p.cat === "jean") },
];

const NOM_DE_L_AMBIANCE: Record<CleAmbiance, string> = { elegance: aTraduire("Chic"), festive: aTraduire("Festif"), noel: aTraduire("Esprit de Noël") };

/**
 * Les noms des looks affichés, dans leur ordre : chacun prend son premier caractère encore libre, pour que deux looks ne portent pas le
 * même nom ; sans caractère libre, le nom de l'ambiance, puis, en dernier recours, le nom suivi d'un numéro. Les noms sont des clés de
 * traduction (aTraduire) ; le numéro s'ajoute après traduction (`numero`). Pure, testée.
 */
export function nomsDesLooks(looks: readonly (readonly Item[])[], ambiance: CleAmbiance | null): { nom: string; numero: number | null }[] {
  const pris = new Map<string, number>();
  return looks.map((pieces) => {
    const siens = CARACTERES.filter((c) => c.vrai(pieces)).map((c) => c.nom);
    const repli = ambiance ? NOM_DE_L_AMBIANCE[ambiance] : aTraduire("Chic");
    const libre = [...siens, repli].find((n) => !pris.has(n));
    if (libre) {
      pris.set(libre, 1);
      return { nom: libre, numero: null };
    }
    const nom = siens[0] ?? repli;
    const n = (pris.get(nom) ?? 1) + 1;
    pris.set(nom, n);
    return { nom, numero: n };
  });
}

/** Le 24 ou le 25 décembre, à la date locale : le réveillon et le jour de Noël. */
export const estJourDeNoel = (date: Date): boolean => date.getMonth() === 11 && (date.getDate() === 24 || date.getDate() === 25);

/**
 * PAS DE PULL DE NOËL AU QUOTIDIEN HORS NOËL. Arbitré d'abord pour la soirée seule (11/12/2026, demandé : « pour les soirées du
 * quotidien, sauf pour le réveillon de Noël et le brunch de Noël, ne pousse pas de pull de Noël »), étendu à TOUTES les occasions le
 * 16/12/2026 (demandé : « hormis pour les fêtes de Noël ne pousse pas de pull de Noël dans les tenues du quotidien »). Hors du 24 et
 * du 25 décembre, tout pull de Noël — discret ou à fond, du dressing comme de la capsule — sort du pool des tenues du quotidien (tenue
 * du jour, Autre tenue, Planifier, idées du Dressing, Composer de la Capsule, style exploré) : le moteur n'en voit pas. L'Édition fêtes
 * compose ses looks à part (composerTenuesDeFete) et n'est pas concernée ; la valise non plus (un séjour n'est pas une tenue du
 * quotidien). Pure, testée.
 */
export function sansPullDeNoelHorsNoel<T extends Item>(pool: readonly T[], date: Date): T[] {
  if (estJourDeNoel(date)) return [...pool];
  return pool.filter((p) => !estPullDeNoel(p));
}

/**
 * L'AMBIANCE « ESPRIT DE NOËL » NE VAUT QUE POUR NOËL (11/12/2026, demandé : « la card Noël doit être grisée si je sélectionne un
 * événement qui n'est pas Noël ») : le repas du 24 et le brunch du 25, pas le réveillon du Nouvel An ni une soirée de fêtes.
 */
export const OCCASIONS_DE_NOEL: readonly CleOccasionFete[] = ["repas_noel", "brunch"];
export function ambiancePossible(ambiance: CleAmbiance, occasion: CleOccasionFete): boolean {
  return ambiance !== "noel" || OCCASIONS_DE_NOEL.includes(occasion);
}

// ── La note ──────────────────────────────────────────────────────────────────

/** Par pièce de l'ambiance choisie, deux au plus : du même ordre qu'une règle de style du moteur (R-S11, 10 points). */
export const BONUS_AMBIANCE = 12;
/** Une tenue avec un vrai pull de Noël, quand on l'a demandé « à fond ». */
export const BONUS_PULL_A_FOND = 30;
/** Une tenue avec un motif d'hiver discret, quand on l'a demandé discret. */
export const BONUS_PULL_DISCRET = 15;
/**
 * Une tenue qui porte une pièce de fête, quand on n'a choisi ni ambiance ni pull (11/12/2026, arbitré : « active le bonus d'édition »).
 * Mesuré le même jour (docs/edition-fetes.md, « Leviers du compositeur ») : au brunch, 23 → 39 looks sur 45 avec une pièce de
 * l'édition ; femme casual chic 0 → 3 sur 3 aux quatre occasions ; aucun look de plus à plusieurs pièces fortes.
 */
export const BONUS_EDITION = 12;
/** Par pièce forte au-delà de la première : « une seule pièce forte par tenue dans la majorité des cas ». */
export const PENALITE_PIECE_FORTE = 25;

export function noteDeFete(pieces: readonly PieceLue[], ambiance: CleAmbiance | null, pull: ChoixPullNoel | null, reglages?: ReglagesFete): number {
  let n = 0;
  const bonusEdition = reglages?.bonusEdition ?? BONUS_EDITION;
  if (bonusEdition && !ambiance && !pull && pieces.some(estPieceDeFete)) n += bonusEdition;
  if (ambiance) n += Math.min(2, pieces.filter((p) => ambiancesDeLaPiece(p).includes(ambiance)).length) * BONUS_AMBIANCE;
  if (pull === "a_fond" && pieces.some(estPullDeNoelAFond)) n += BONUS_PULL_A_FOND;
  if (pull === "discret" && pieces.some(estMotifDiscret)) n += BONUS_PULL_DISCRET;
  const fortes = pieces.filter(estPieceForte).length;
  if (fortes > 1) n -= (fortes - 1) * (reglages?.penalitePieceForte ?? PENALITE_PIECE_FORTE);
  return n;
}

// ── Les tenues ───────────────────────────────────────────────────────────────

export interface TenueDeFete {
  ids: number[];
  note: number;
}

export interface ParametresFete {
  pool: Item[];
  meteo: Weather;
  occasion: OccasionFete;
  ambiance: CleAmbiance | null;
  pull: ChoixPullNoel | null;
  preferredHexes: string[];
  gender: "femme" | "homme" | null;
  /** La morphologie DÉCLARÉE, pour une femme (arbitrage du 10/12/2026) ; null sinon. */
  morphology: string | null;
  colorimetrie?: ColorimetrieMoteur | null;
  coupesPreferees?: readonly CoupePreferee[] | null;
  nombre?: number;
  tirages?: number;
  /**
   * LES LEVIERS À MESURER (11/12/2026, scripts/edition-fetes.audit.ts) : omis, la composition est celle d'origine (règle d'audit :
   * un paramètre facultatif, jamais un second pipeline). Aucun écran ne les passe tant qu'un levier n'est pas arbitré.
   */
  reglages?: ReglagesFete;
}

export interface ReglagesFete {
  /** Par pièce forte au-delà de la première (PENALITE_PIECE_FORTE par défaut). */
  penalitePieceForte?: number;
  /** Écarter les tenues à plus d'une pièce forte quand il en reste au moins `nombre` qui n'en ont qu'une. */
  unePieceForte?: boolean;
  /** Sans ambiance ni pull choisis : bonus d'une tenue qui porte au moins une pièce de fête (BONUS_EDITION par défaut, 0 : sans). */
  bonusEdition?: number;
  /** Mesure seulement : le comportement d'avant le 12/12/2026, tous les tirages sur le pool entier (la réponse au pull n'est qu'un bonus). */
  sansPoolDuPull?: boolean;
  /** Mesure seulement : les looks qui portent le pull voulu ne passent pas devant les autres (comportement d'avant le 12/12/2026). */
  sansTriDuPull?: boolean;
}

/** Tirages du moteur par composition : assez pour trois tenues distinctes à départager. */
export const TIRAGES_FETE = 16;

const CONTEXTE: { workMode: WorkMode; dateContext: DateContext } = { workMode: "Présentiel", dateContext: "Verre" };
const cle = (ids: readonly number[]) => [...ids].sort((a, b) => a - b).join(",");

export function estHabillee(o: OccasionFete, ambiance: CleAmbiance | null): boolean {
  return o.habillee === true || (o.habillee === "si_festive" && ambiance === "festive");
}

/**
 * LES TENUES : `tirages` tirages du moteur, dédoublonnés, complets seulement (isCompleteOutfit), notés (note du moteur + noteDeFete),
 * les `nombre` meilleures. Moins de `nombre`, voire aucune, quand le moteur n'en trouve pas : l'écran le dit.
 */
export function composerTenuesDeFete(p: ParametresFete): TenueDeFete[] {
  const nombre = p.nombre ?? 3;
  const habillee = estHabillee(p.occasion, p.ambiance);
  const vues = new Set<string>();
  const notees: (TenueDeFete & { fortes: number })[] = [];
  // LA RÉPONSE AU PULL DE NOËL SE VOIT DANS LES LOOKS (12/12/2026, signalé : « Oui, à fond ! » choisi, aucun pull de Noël dans les looks).
  // Le bonus seul ne suffisait pas : le moteur tirait le plus souvent un autre pull du dressing. Pour « à fond » (ou « discret »), les
  // premiers tirages ne gardent, PARMI LES PULLS, que ceux qui répondent ; le moteur reste seul juge de tout le reste. Les tirages
  // suivants reprennent le pool entier, pour compléter quand ces pulls ne suffisent pas.
  const pullVoulu = p.pull === "a_fond" ? estPullDeNoelAFond : p.pull === "discret" ? estMotifDiscret : null;
  const poolDuPull = pullVoulu && !p.reglages?.sansPoolDuPull ? p.pool.filter((x) => x.cat !== "pull" || pullVoulu(x)) : null;
  const avecPull = poolDuPull && poolDuPull.some((x) => x.cat === "pull") ? poolDuPull : null;
  const tirages = p.tirages ?? TIRAGES_FETE;
  for (let i = 0; i < tirages; i++) {
    const r = genererTenueHumeur({
      pool: avecPull && i < tirages / 2 ? avecPull : p.pool,
      weather: p.meteo,
      occasion: p.occasion.occasion,
      ...CONTEXTE,
      preferredHexes: p.preferredHexes,
      gender: p.gender,
      morphology: p.morphology,
      colorimetrie: p.colorimetrie,
      coupesPreferees: p.coupesPreferees,
      humeurs: [],
      soireeHabillee: habillee,
      // Une fête en intérieur (11/12/2026, arbitré) : des sandales à talons noires restent possibles l'hiver ; pas au brunch.
      interieurFestif: p.occasion.occasion !== "quotidien",
    });
    if (r.noCompleteOutfit || !r.ids.length) continue;
    const k = cle(r.ids);
    if (vues.has(k)) continue;
    vues.add(k);
    const pieces = r.ids.map((id) => p.pool.find((x) => x.id === id)).filter((x): x is Item => Boolean(x));
    if (!isCompleteOutfit(pieces)) continue;
    const { score } = computeLookScore(pieces, p.occasion.occasion, p.preferredHexes, p.morphology, new Set(), p.meteo, CONTEXTE.workMode, CONTEXTE.dateContext, p.pool, p.colorimetrie, undefined, undefined, p.coupesPreferees);
    notees.push({ ids: r.ids, note: score + noteDeFete(pieces, p.ambiance, p.pull, p.reglages), fortes: pieces.filter(estPieceForte).length });
  }
  let retenues = notees;
  if (p.reglages?.unePieceForte) {
    const sobres = notees.filter((t) => t.fortes <= 1);
    if (sobres.length >= nombre) retenues = sobres;
  }
  // Puis les looks qui portent le pull voulu passent DEVANT les autres, quelle que soit leur note : la réponse a été donnée, elle se voit
  // d'abord ; un look sans ce pull ne complète que s'il en manque.
  const porte = (ids: readonly number[]) => (pullVoulu && !p.reglages?.sansTriDuPull && ids.some((id) => { const x = p.pool.find((q) => q.id === id); return !!x && x.cat === "pull" && pullVoulu(x); }) ? 1 : 0);
  return retenues
    .sort((a, b) => porte(b.ids) - porte(a.ids) || b.note - a.note)
    .slice(0, nombre)
    .map(({ ids, note }) => ({ ids, note }));
}
