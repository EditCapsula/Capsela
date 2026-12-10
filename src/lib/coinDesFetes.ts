import type { Weather } from "./data";
import type { CoupePreferee } from "./preferencesSilhouette";
import type { ColorimetrieMoteur } from "./colorimetrieMoteur";
import type { DateContext, Item, WorkMode } from "./types";
import { computeLookScore, isCompleteOutfit } from "./logic";
import { genererTenueHumeur, type Humeur } from "./humeur";
import { estDansLUnivers } from "./univers";
import { styleFit } from "./capsule";
import { STYLE_ID_TO_CATALOG_LABEL, type StyleId } from "./profile";
import { aTraduire } from "./langue";

/*
 * LE COIN DES FÊTES (10/12/2026, demandé par la propriétaire : « afficher des tenues spéciales pour les fêtes de fin d'année selon le
 * style de l'utilisateur et sa morphologie si femme »). Arbitré le même jour :
 *   · deux moments, le réveillon de Noël et le Nouvel An ;
 *   · une carte sur l'Accueil, du 1er décembre au 1er janvier, qui ouvre un écran dédié ;
 *   · les pièces du dressing et de la capsule, plus les pièces de fête du catalogue (paillettes, velours, satin…) du style de
 *     l'utilisatrice, proposées en suggestion ;
 *   · la morphologie déclarée, pour une femme, entre dans le TRI seulement : rien n'est affiché à son sujet.
 *
 * Un seul moteur (CLAUDE.md) : chaque tenue est un tirage de genererTenueHumeur (generateOutfitWithFallback), en soirée HABILLÉE
 * (soireeHabillee : formalité 4, talons préférés pour une femme). Ce module ne fait que départager des tenues que le moteur a déjà
 * produites : la note du moteur (computeLookScore, qui porte la morphologie et les coupes préférées) plus un bonus par pièce aux
 * matières du moment. Aucune contrainte du moteur n'est remplacée : une pièce de fête hors saison ou déclarée pour d'autres occasions
 * reste écartée par le moteur.
 *
 * Mesuré le 10/12/2026 (scripts/coin-des-fetes.audit.ts, dressing vide, capsule d'hiver) : trois tenues par moment pour chaque style
 * et chaque genre. Elles portent une pièce de fête en femme Romantique, Glamour et Créatif ; ailleurs, le catalogue n'en a aucune
 * du style (homme : aucune), ou aucune que le moteur admette l'hiver en soirée (femme Casual chic) — ce sont alors des soirées
 * habillées composées avec la capsule.
 */

export type CleMomentFete = "reveillon" | "nouvel_an";

export interface MomentFete {
  cle: CleMomentFete;
  titre: string;
  /** Le second temps du titre, en italique (« de Noël »). */
  titreItalique: string;
  quand: string;
  phrase: string;
  /**
   * L'envie du moment (humeur.ts), comme dans Planifier. PAS passée au moteur par défaut (avecEnvie) : mesuré le 10/12/2026 (audit
   * coin-des-fetes, même exécution), elle fait retenir presque toujours la même tenue — Nouvel An Glamour : 1 tenue avec, 3 sans —, et
   * n'apporte nulle part plus de pièces de fête. Gardée comme levier de mesure.
   */
  humeurs: readonly Humeur[];
  /** Les matières et finitions du moment : chaque pièce de la tenue qui en porte une ajoute BONUS_MATIERE_DU_MOMENT à sa note. */
  matieres: RegExp;
}

/** Les matières et finitions de fête, lues sur le nom, le sous-type et la matière, comme les autres familles de pièces. */
const MATIERES_DE_FETE = /paillet|sequin|lame\b|lamee|metallis|strass|velours|satin|lurex|brillant|scintill/;

export const MOMENTS_FETES: readonly MomentFete[] = [
  {
    cle: "reveillon",
    titre: aTraduire("Le réveillon"),
    titreItalique: aTraduire("de Noël"),
    quand: aTraduire("Le 24 décembre au soir"),
    phrase: aTraduire("Une tenue chic et chaleureuse, pour un dîner qui dure."),
    humeurs: ["elegant"],
    matieres: /velours|satin|soie|cachemire|lurex|maille|brillant/,
  },
  {
    cle: "nouvel_an",
    titre: aTraduire("Le Nouvel"),
    titreItalique: aTraduire("An"),
    quand: aTraduire("Le 31 décembre au soir"),
    phrase: aTraduire("La tenue la plus festive de l'année, pour passer minuit."),
    humeurs: ["audacieux"],
    matieres: /paillet|sequin|lame\b|lamee|metallis|strass|satin|velours|scintill|brillant/,
  },
];

/** Le bonus de note par pièce aux matières du moment : du même ordre qu'une règle de style du moteur (R-S11, 10 points). */
export const BONUS_MATIERE_DU_MOMENT = 12;
/** Tirages du moteur par moment : assez pour avoir trois tenues distinctes à départager. */
export const TIRAGES_PAR_MOMENT = 14;

// La matière BRUTE du catalogue d'abord (matiereBrute, vestiaire.ts) : la matière normalisée réduit « Velours côtelé » à « Velours ».
const texte = (it: Pick<Item, "name" | "subtype" | "matiere"> & { matiereBrute?: string }): string =>
  `${it.subtype ?? ""} ${it.name || ""} ${it.matiereBrute ?? ""} ${it.matiere ?? ""}`.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Le coin est ouvert du 1er décembre au 1er janvier inclus, à la date LOCALE de l'appareil. */
export function coinDesFetesOuvert(date: Date): boolean {
  const mois = date.getMonth();
  return mois === 11 || (mois === 0 && date.getDate() === 1);
}

/**
 * Pas des pièces de fête, malgré leur matière (mesuré le 10/12/2026, audit coin-des-fetes) : le velours CÔTELÉ, une matière de jour,
 * et les chaussons d'intérieur en velours.
 */
const PAS_DE_FETE = /cotele|chausson/;

/**
 * Les moments encore à venir à cette date : le réveillon jusqu'au 25 décembre, le Nouvel An jusqu'au 1er janvier. Un moment passé
 * n'est plus proposé.
 */
export function momentsAVenir(date: Date): MomentFete[] {
  if (!coinDesFetesOuvert(date)) return [];
  const apresNoel = date.getMonth() === 0 || date.getDate() > 25;
  return MOMENTS_FETES.filter((m) => m.cle !== "reveillon" || !apresNoel);
}

/** Une pièce de fête : paillettes, sequins, lamé, métallisé, strass, velours, satin, lurex. */
export function estPieceDeFete(it: Pick<Item, "name" | "subtype" | "matiere"> & { matiereBrute?: string }): boolean {
  const t = texte(it);
  return MATIERES_DE_FETE.test(t) && !PAS_DE_FETE.test(t);
}

/** Une pièce porte-t-elle une matière du moment ? */
export function porteLaMatiereDuMoment(it: Pick<Item, "name" | "subtype" | "matiere"> & { matiereBrute?: string }, moment: MomentFete): boolean {
  const t = texte(it);
  return moment.matieres.test(t) && !PAS_DE_FETE.test(t);
}

/**
 * Les pièces de fête du catalogue proposées à cette utilisatrice : de son univers (genre déclaré, estDansLUnivers) et d'un de ses
 * styles. Sans style au profil, aucune : la propriétaire a demandé des tenues « selon le style ».
 */
export function piecesDeFeteDuStyle(catalogue: readonly Item[], genre: "femme" | "homme" | null, styles: readonly string[]): Item[] {
  // Un identifiant inconnu (style retiré, profil ancien) ne donne aucun libellé : il est ignoré.
  const libelles = styles.map((s) => STYLE_ID_TO_CATALOG_LABEL[s as StyleId]).filter(Boolean);
  if (!libelles.length) return [];
  return catalogue.filter((it) => estPieceDeFete(it) && estDansLUnivers(it, genre) && libelles.some((l) => styleFit(it, l)));
}

/** Le pool d'un moment : le pool de planification (dressing + capsule), plus les pièces de fête du style qui n'y sont pas déjà. */
export function poolDesFetes(poolDeBase: readonly Item[], piecesDeFete: readonly Item[]): Item[] {
  const ids = new Set(poolDeBase.map((p) => p.id));
  return [...poolDeBase, ...piecesDeFete.filter((p) => !ids.has(p.id))];
}

export interface TenueDeFete {
  ids: number[];
  note: number;
}

export interface ParametresFetes {
  pool: Item[];
  meteo: Weather;
  moment: MomentFete;
  preferredHexes: string[];
  gender: "femme" | "homme" | null;
  /** La morphologie DÉCLARÉE : passée seulement pour une femme (arbitrage du 10/12/2026) ; null sinon. */
  morphology: string | null;
  colorimetrie?: ColorimetrieMoteur | null;
  coupesPreferees?: readonly CoupePreferee[] | null;
  nombre?: number;
  tirages?: number;
  /** Levier de mesure : l'envie du moment (humeurs) passée au moteur. Cf. composerTenuesDeFete. */
  avecEnvie?: boolean;
}

const CONTEXTE: { workMode: WorkMode; dateContext: DateContext } = { workMode: "Présentiel", dateContext: "Verre" };

/** La clé d'une tenue, pour ne jamais proposer deux fois la même. */
const cle = (ids: readonly number[]) => [...ids].sort((a, b) => a - b).join(",");

/**
 * LES TENUES D'UN MOMENT : `tirages` tirages du moteur (soirée habillée, envie du moment), dédoublonnés, notés (note du moteur +
 * bonus des matières du moment), puis les `nombre` meilleures. Seules les tenues complètes (isCompleteOutfit) sont gardées : une
 * carte ne montre jamais une tenue sans chaussures. Rend moins de `nombre` tenues, voire aucune, quand le moteur n'en trouve pas.
 */
export function composerTenuesDeFete(p: ParametresFetes): TenueDeFete[] {
  const nombre = p.nombre ?? 3;
  const vues = new Set<string>();
  const notees: TenueDeFete[] = [];
  for (let i = 0; i < (p.tirages ?? TIRAGES_PAR_MOMENT); i++) {
    const r = genererTenueHumeur({
      pool: p.pool,
      weather: p.meteo,
      occasion: "soiree",
      ...CONTEXTE,
      preferredHexes: p.preferredHexes,
      gender: p.gender,
      morphology: p.morphology,
      colorimetrie: p.colorimetrie,
      coupesPreferees: p.coupesPreferees,
      humeurs: p.avecEnvie ? p.moment.humeurs : [],
      soireeHabillee: true,
    });
    if (r.noCompleteOutfit || !r.ids.length) continue;
    const k = cle(r.ids);
    if (vues.has(k)) continue;
    vues.add(k);
    const pieces = r.ids.map((id) => p.pool.find((x) => x.id === id)).filter((x): x is Item => Boolean(x));
    if (!isCompleteOutfit(pieces)) continue;
    const { score } = computeLookScore(pieces, "soiree", p.preferredHexes, p.morphology, new Set(), p.meteo, CONTEXTE.workMode, CONTEXTE.dateContext, p.pool, p.colorimetrie, undefined, undefined, p.coupesPreferees);
    const bonus = pieces.filter((x) => porteLaMatiereDuMoment(x, p.moment)).length * BONUS_MATIERE_DU_MOMENT;
    notees.push({ ids: r.ids, note: score + bonus });
  }
  return notees.sort((a, b) => b.note - a.note).slice(0, nombre);
}
