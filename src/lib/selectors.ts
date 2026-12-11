import { premiereAppellation } from "./barre";
import { CATLABEL, CATS, MONTHS_FR, OCCASION_STYLE_PREFS, OCC_LABELS, occasionShortLabel, type Weather } from "./data";
import { chaussureHabillee, estDenim, formalityOf } from "./attributes";
import { estChaussureDeGrandFroid, estChaussureDEte, estContexteMaison, estSandaleNoireAtalons, SEUIL_CHAUSSURES_D_ETE, SEUIL_GRAND_FROID } from "./logic";
import { basCourt, estCuissarde } from "./forme";
import { isCatalogId } from "./catalog";
import { contexteCapsule, estDeSaison, occasionsOf, saisonCalendairePour, type ContexteSaisonnier } from "./capsule";
import type { CapsuleSeason, CategoryKey, FiltrePieces, HistoryEntry, Item, OccasionKey, SavedLook, Season, WorkMode } from "./types";
import { degresUnite } from "./unites";

/**
 * "Wishlist" (Mes looks, recette 23/08/2026) n'est pas une 3ᵉ façon
 * d'enregistrer un look : c'est un filtre calculé sur les looks existants
 * (Enregistrés ou Créés par moi) qui contiennent encore au moins une pièce
 * suggérée pas encore possédée.
 */
export function isWishlistLook(look: SavedLook): boolean {
  return look.pieceIds.some((id) => isCatalogId(id));
}

/** Nombre de fois où la combinaison exacte d'un look a été portée (même jeu de pièces dans l'historique), jamais un compteur séparé et désynchronisable. */
export function lookWornCount(look: SavedLook, history: HistoryEntry[]): number {
  const key = [...look.pieceIds].sort((a, b) => a - b).join(",");
  return history.filter((h) => [...h.pieceIds].sort((a, b) => a - b).join(",") === key).length;
}

export function neverWornItems(pool: Item[]): Item[] {
  return pool.filter((i) => i.worn == null);
}

/**
 * Pièces de la capsule active jamais portées (recette 20/08/2026, "À
 * redécouvrir" du Journal) — distinct de neverWornItems (dressing réel
 * uniquement) : porte sur le pool effectif affiché (réel + suggestions),
 * jamais présentes dans l'historique des tenues portées.
 */
export function neverWornInPool(pool: Item[], history: HistoryEntry[]): Item[] {
  return pool.filter((i) => !wornFromHistory(history, i.id));
}

const MONTHS = MONTHS_FR;
const DAYS_SHORT = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];

/** "Porté récemment" est déclaré uniquement via l'action explicite "marquer comme porté" (Journal), jamais déduit d'une simple suggestion ou tenue générée. */
export function wornFromHistory(history: HistoryEntry[], id: number): boolean {
  return history.some((h) => h.pieceIds.includes(id));
}

/** Nombre de ports par pièce, dérivé exclusivement de l'historique réel. */
export function wearCounts(history: HistoryEntry[]): Map<number, number> {
  const counts = new Map<number, number>();
  history.forEach((h) => h.pieceIds.forEach((id) => counts.set(id, (counts.get(id) || 0) + 1)));
  return counts;
}

/**
 * Jours écoulés depuis le dernier port réel d'une pièce, dérivé de la date
 * de la plus récente entrée d'historique qui la contient — jamais du champ
 * Item.worn stocké (correctif 25/08/2026, signalé : "Aujourd'hui" restait
 * affiché indéfiniment). worn n'est mis à jour QUE par une action "porter"
 * explicite (wearPieceToday/wearOutfitToday/wearLookToday, store.tsx), qui
 * le fige à 0 — rien ne le fait ensuite "vieillir" jour après jour tant
 * qu'aucune nouvelle action n'est déclenchée : une pièce portée il y a 3
 * semaines restait donc affichée "Porté aujourd'hui" jusqu'à son prochain
 * port réel. null si la pièce n'apparaît dans aucune entrée d'historique
 * (jamais porté).
 */
export function daysSinceWorn(history: HistoryEntry[], itemId: number, now: number = Date.now()): number | null {
  let latestTs: number | null = null;
  for (const h of history) {
    if (h.pieceIds.includes(itemId) && (latestTs == null || h.ts > latestTs)) latestTs = h.ts;
  }
  if (latestTs == null) return null;
  // Jours CALENDAIRES (02/10/2026, signalé : « Aujourd'hui » sur une pièce non portée ce jour-là). L'ancien
  // calcul comptait des tranches de 24 h : une pièce portée hier à 20 h restait « aujourd'hui » jusqu'à 20 h.
  // On compare les minuits locaux ; round absorbe le changement d'heure (23 h ou 25 h dans la journée).
  const minuit = (ms: number) => {
    const d = new Date(ms);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  };
  return Math.max(0, Math.round((minuit(now) - minuit(latestTs)) / 86400000));
}

/**
 * Durée minimale de présence dans le dressing au cours d'une saison (ou en
 * continu pour "Toutes saisons") pour qu'elle "compte" comme une vraie
 * occasion manquée (recette 25/08/2026, "Jamais portées") — une pièce
 * ajoutée en toute fin de saison n'a pas eu de chance réelle d'être
 * portée pendant celle-ci (ex. ajoutée le 25 août : l'été qui se termine
 * ne doit pas jouer contre elle). Même durée que l'ancien seuil continu
 * ad hoc de PieceScreen, désormais remplacé par inactivityInfo — un seul
 * repère dans toute l'app.
 */
const MIN_SEASON_PRESENCE_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Fenêtre calendaire la plus récente déjà entièrement écoulée pour le
 * bucket saisonnier d'une pièce. Item.season ne distingue que 2 buckets
 * (Printemps / Été combinés, Automne / Hiver combinés) — jamais les 4
 * saisons individuelles : une pièce du dressing réel n'a pas de
 * granularité plus fine (capsuleSeasons, source vestiaire_universel
 * uniquement, n'existe jamais pour elle, cf. son commentaire dans
 * types.ts). "Toutes saisons" n'a pas de fenêtre calendaire : gérée à
 * part par un seuil continu (cf. inactivityInfo).
 */
function lastCompletedSeasonWindow(season: Season, now: number): { start: number; end: number } | null {
  if (season === "Toutes saisons") return null;
  const isWarm = season === "Printemps / Été";
  const windowFor = (y: number) =>
    isWarm
      ? { start: new Date(y, 2, 1).getTime(), end: new Date(y, 8, 1).getTime() } // 1 mars → 1 sept
      : { start: new Date(y, 8, 1).getTime(), end: new Date(y + 1, 2, 1).getTime() }; // 1 sept → 1 mars
  let year = new Date(now).getFullYear();
  let w = windowFor(year);
  while (w.end > now) {
    year -= 1;
    w = windowFor(year);
  }
  return w;
}

export interface InactivityInfo {
  /** true seulement si une fenêtre saisonnière pertinente (ou le seuil continu pour "Toutes saisons") est déjà entièrement écoulée sans port, ET que la pièce était présente assez longtemps pendant celle-ci. */
  inactive: boolean;
  /** Libellé de la période concernée pour un message contextualisé (ex. "le printemps/été dernier") — null si "Toutes saisons" (seuil continu, aucune saison à nommer) ou si inactive est false. */
  periodLabel: string | null;
}

const INACTIVE_NONE: InactivityInfo = { inactive: false, periodLabel: null };

/**
 * Détecte une pièce "candidate à la réactivation" (recette 25/08/2026,
 * brief "Jamais portées") — distinct de "jamais portée" (aucun port
 * enregistré, un simple fait) : ici, une saison pertinente entière (ou le
 * seuil continu pour "Toutes saisons") s'est écoulée sans port ALORS que
 * la pièce était déjà présente assez longtemps pour avoir eu sa chance.
 * Jamais calculé sur la seule ancienneté en mois, sans tenir compte de la
 * saison de la pièce (une pièce Été qui n'a pas été portée cet hiver
 * n'est jamais inactive pour cette raison — ce n'est pas sa saison).
 * Ne fait jamais rien pour une pièce déjà portée au moins une fois (worn
 * != null) : ce module ne concerne que le cas "jamais portée".
 */
export function inactivityInfo(item: Item): InactivityInfo {
  if (item.worn != null) return INACTIVE_NONE;
  if (item.createdAt == null) return INACTIVE_NONE;
  const now = Date.now();

  if (item.season === "Toutes saisons") {
    return now - item.createdAt >= MIN_SEASON_PRESENCE_MS ? { inactive: true, periodLabel: null } : INACTIVE_NONE;
  }

  const w = lastCompletedSeasonWindow(item.season, now);
  if (!w) return INACTIVE_NONE;
  const presenceStart = Math.max(item.createdAt, w.start);
  if (w.end - presenceStart < MIN_SEASON_PRESENCE_MS) return INACTIVE_NONE;
  const periodLabel = item.season === "Printemps / Été" ? "le printemps/été dernier" : "l'automne/hiver dernier";
  return { inactive: true, periodLabel };
}

/**
 * La saison la plus récente déjà entièrement écoulée, quel que soit son type
 * (printemps/été OU automne/hiver) — celle des deux fenêtres de
 * lastCompletedSeasonWindow qui s'est terminée le plus tard. Sert de
 * "dernière saison" à une pièce "Toutes saisons", qui n'en a pas de propre.
 */
function lastCompletedAnyWindow(now: number): { start: number; end: number } {
  const chaude = lastCompletedSeasonWindow("Printemps / Été", now)!;
  const froide = lastCompletedSeasonWindow("Automne / Hiver", now)!;
  return chaude.end > froide.end ? chaude : froide;
}

/**
 * Les deux saisons écoulées les plus récentes, bout à bout — soit une année
 * pleine, jamais une durée fixe de 365 jours : même découpage au 1er mars et
 * au 1er septembre que lastCompletedSeasonWindow. `ancienneFin` est la fin de
 * la plus ancienne des deux, pour vérifier la présence minimale.
 */
function deuxDernieresSaisons(now: number): { start: number; end: number; ancienneFin: number } {
  const chaude = lastCompletedSeasonWindow("Printemps / Été", now)!;
  const froide = lastCompletedSeasonWindow("Automne / Hiver", now)!;
  const ancienne = chaude.start < froide.start ? chaude : froide;
  return { start: ancienne.start, end: Math.max(chaude.end, froide.end), ancienneFin: ancienne.end };
}

const MS_PAR_MOIS = 30.4375 * 24 * 60 * 60 * 1000;

/**
 * Où en est une pièce dans sa vie portée (refonte du Journal, 25/09/2026).
 * Les quatre cas du brief, §7 :
 *
 * - "jamais"    : aucune entrée d'historique ne la contient ;
 * - "recente"   : portée pendant sa dernière saison écoulée, ou depuis ;
 * - "delaissee" : pas portée de toute sa dernière saison écoulée, alors
 *                 qu'elle était déjà là — « À sortir du placard » ;
 * - "a_vendre"  : pas portée des deux dernières saisons écoulées, bout à
 *                 bout (une année pleine) — « à envisager de vendre ».
 *
 * AUCUN SEUIL NOUVEAU. Règle arbitrée le 25/09/2026 (« Règle existante, par
 * saison ») : on reprend les fenêtres de inactivityInfo (1er mars / 1er
 * septembre, jamais une ancienneté brute en mois) et son seuil de présence
 * MIN_SEASON_PRESENCE_MS. inactivityInfo reste inchangée : elle ne parle que
 * des pièces jamais portées, et deux écrans en dépendent (Jamais portées,
 * fiche pièce). Cette fonction-ci couvre en plus les pièces portées il y a
 * longtemps, qu'elle ignorait.
 *
 * Une pièce d'été non portée cet hiver n'est jamais "délaissée" pour ça : on
 * compare au printemps/été écoulé. Une pièce "Toutes saisons" est comparée à
 * la plus récente saison écoulée, quelle qu'elle soit.
 *
 * "a_vendre" n'est rendu que pour une pièce du dressing réel (createdAt
 * connu) : une suggestion du catalogue ne s'achète pas, elle ne se revend
 * donc pas. Pour une pièce jamais portée, la même exigence de présence
 * s'applique : ajoutée il y a trois semaines, elle n'est candidate à rien.
 *
 * Le dernier port est lu dans l'historique réel (comme daysSinceWorn),
 * jamais dans Item.worn, figé par la dernière action « porter ».
 */
export type EtatPort = "jamais" | "recente" | "delaissee" | "a_vendre";

export interface EtatDePort {
  etat: EtatPort;
  /** Horodatage du dernier port réel, null si jamais portée. */
  dernierPort: number | null;
  /** Mois pleins écoulés depuis le dernier port, null si jamais portée. */
  moisSansPort: number | null;
}

export function etatDePort(item: Item, history: HistoryEntry[], now: number = Date.now()): EtatDePort {
  let dernier: number | null = null;
  let premier: number | null = null;
  for (const h of history) {
    if (!h.pieceIds.includes(item.id)) continue;
    if (dernier == null || h.ts > dernier) dernier = h.ts;
    if (premier == null || h.ts < premier) premier = h.ts;
  }
  const annee = deuxDernieresSaisons(now);
  // Présente depuis quand : son ajout au dressing, ou à défaut son premier
  // port (on ne porte pas une pièce qu'on n'a pas encore).
  const presenceDepuis = Math.min(item.createdAt ?? Infinity, premier ?? Infinity);
  const presenteToutLAnnee =
    item.createdAt != null && annee.ancienneFin - Math.max(presenceDepuis, annee.start) >= MIN_SEASON_PRESENCE_MS;

  if (dernier == null) {
    return { etat: presenteToutLAnnee ? "a_vendre" : "jamais", dernierPort: null, moisSansPort: null };
  }

  const moisSansPort = moisDepuis(dernier, now);
  const saison = item.season === "Toutes saisons" ? lastCompletedAnyWindow(now) : lastCompletedSeasonWindow(item.season, now)!;
  if (dernier >= saison.start) return { etat: "recente", dernierPort: dernier, moisSansPort };

  if (dernier < annee.start && presenteToutLAnnee) return { etat: "a_vendre", dernierPort: dernier, moisSansPort };
  const presenceSaison = saison.end - Math.max(presenceDepuis, saison.start);
  return { etat: presenceSaison >= MIN_SEASON_PRESENCE_MS ? "delaissee" : "recente", dernierPort: dernier, moisSansPort };
}

/**
 * Peut-on DIRE d'une pièce sans port dans l'historique qu'elle attend, « jamais portée » (12/10/2026, revue du Journal) ? Deux cas où les
 * données ne permettent pas de l'affirmer :
 *   · elle a été ajoutée il y a moins de 30 jours (MIN_SEASON_PRESENCE_MS, le seuil de présence déjà utilisé partout) : une pièce
 *     fraîchement importée n'est pas « oubliée », elle n'a simplement pas eu le temps d'être portée ;
 *   · `Item.worn` dit qu'elle l'a été (action « porté » hors d'une tenue validée) alors que l'historique n'a pas d'entrée.
 * Une pièce sans date d'ajout (enregistrée avant la colonne) reste admise : on ne sait pas qu'elle est récente.
 * Limite connue : l'historique ne contient que les tenues validées ; « aucun port enregistré » n'est pas « jamais portée » au sens strict.
 */
export function peutEtreDiteJamaisPortee(item: Item, now: number = Date.now()): boolean {
  if (item.worn != null) return false;
  return item.createdAt == null || now - item.createdAt >= MIN_SEASON_PRESENCE_MS;
}

/** Mois pleins écoulés depuis un horodatage — même mesure pour « sans port » et « dans ton dressing depuis ». */
export function moisDepuis(ts: number, now: number = Date.now()): number {
  return Math.max(0, Math.floor((now - ts) / MS_PAR_MOIS));
}

/** « octobre 2025 » — le mois et l'année d'un dernier port, sans le jour : à cette distance, le jour ne dit plus rien. */
export function moisAnnee(ts: number): string {
  const d = new Date(ts);
  return MONTHS[d.getMonth()] + " " + d.getFullYear();
}

/**
 * LA BASE UNIQUE DES CHIFFRES DU JOURNAL (audit du 25/09/2026).
 *
 * L'incohérence corrigée : « 1 pièce utilisée » et « 33 % de ta capsule
 * portée » venaient de journalStats — pièces du DRESSING RÉEL seulement, via
 * le champ figé Item.worn — pendant que « 17 pièces attendent », les pièces
 * fétiches et la timeline lisaient l'HISTORIQUE sur le pool affiché (dressing
 * réel + suggestions de la capsule). Une utilisatrice qui porte surtout des
 * pièces de sa capsule voyait donc 1 pièce utilisée à côté de 17 pièces
 * non portées et de trois pièces fétiches.
 *
 * Une seule base désormais, pour toutes les métriques du Journal : le pool
 * affiché (la capsule telle qu'elle la voit), et l'historique réel.
 *   portees + jamais === total,  pourcentage = portees / total.
 * journalStats reste inchangée : « Mes pièces » et « Jamais portées »
 * continuent de compter le dressing réel, ce qui est leur périmètre.
 */
export interface CapsuleJournal {
  total: number;
  /** Pièces uniques du pool présentes dans au moins une tenue portée. */
  portees: number;
  /** Pièces du pool absentes de tout l'historique. */
  jamais: number;
  pourcentage: number;
}

export function capsuleJournal(pool: Item[], history: HistoryEntry[]): CapsuleJournal {
  const portesIds = new Set(history.flatMap((h) => h.pieceIds));
  const ids = new Set(pool.map((i) => i.id));
  const total = ids.size;
  const portees = [...ids].filter((id) => portesIds.has(id)).length;
  return { total, portees, jamais: total - portees, pourcentage: total ? Math.round((portees / total) * 100) : 0 };
}

export interface JournalStats {
  total: number;
  worn: number;
  never: number;
  pctWorn: number;
  hasItems: boolean;
  wornThisWeek: number;
  /** Rotation réelle du dressing (recette 23/08/2026) — remplace la mise en avant du seul "% déjà porté", qui perd tout intérêt une fois à 100 %. */
  wornOften: number;
  wornRarely: number;
}

/**
 * Statistiques du Journal : part du dressing réel déjà portée (au moins une
 * fois), rotation (souvent/peu portées), et tenues portées cette semaine.
 *
 * Correctif 26/08/2026 (signalé : "1 pièce pas encore portée" dans le
 * Journal alors que "Mes pièces"/"Jamais portées" en comptaient 2) —
 * `never`/`worn`/`pctWorn` dérivaient d'une présence dans l'historique
 * (wearCounts), un second repère qui pouvait diverger du champ Item.worn
 * (ex. une pièce "Corrigée" après un port par erreur : worn revient à null,
 * mais l'entrée d'historique correspondante, elle, n'est jamais retirée).
 * Utilise désormais neverWornItems (même source que Mes pièces/Jamais
 * portées, item.worn === null) : un seul repère "jamais portée" dans toute
 * l'app, jamais deux calculs qui peuvent se contredire. wornOften/wornRarely
 * restent basés sur les comptes réels de l'historique (fréquence de port,
 * pas simple présence/absence).
 */
export function journalStats(items: Item[], history: HistoryEntry[]): JournalStats {
  const total = items.length;
  const counts = wearCounts(history);
  const never = neverWornItems(items).length;
  const worn = total - never;
  const pctWorn = total ? Math.round((worn / total) * 100) : 0;
  const wornOften = items.filter((i) => (counts.get(i.id) || 0) >= 3).length;
  const wornRarely = items.filter((i) => {
    const c = counts.get(i.id) || 0;
    return c >= 1 && c <= 2;
  }).length;
  const wornThisWeek = history.filter((h) => {
    const diffDays = (Date.now() - h.ts) / 86400000;
    return diffDays >= 0 && diffDays < 7;
  }).length;
  return { total, worn, never, pctWorn, hasItems: total > 0, wornThisWeek, wornOften, wornRarely };
}

export interface JournalInsights {
  wornThisMonth: number;
  distinctPiecesWornThisMonth: number;
  /** Occasion dominante du mois, null si moins de 3 tenues ce mois-ci — la clé, pour qu'un écran puisse en tirer sa propre phrase. */
  topOccasion: OccasionKey | null;
  /** Libellé court de l'occasion dominante du mois (ex. "Quotidien"), null si moins de 3 tenues ce mois-ci. */
  topOccasionShort: string | null;
  /** Part (0-100) des tenues du mois relevant de l'occasion dominante. */
  topOccasionShare: number | null;
  /** Mois civil de référence (0-11) — celui de toutes les valeurs ci-dessus, pour le nommer à l'écran sans le déduire d'une tenue. */
  mois: number;
}

/**
 * "Ton mois en chiffres" (recette 23/08/2026) — toutes les statistiques de
 * ce bloc partagent la même période de référence (mois civil en cours),
 * dérivées exclusivement de l'historique réellement enregistré, jamais de
 * chiffre inventé. topOccasionShort est null s'il n'y a pas assez de
 * données pour dégager une tendance (moins de 3 tenues ce mois-ci).
 */
export function journalInsights(history: HistoryEntry[]): JournalInsights {
  const now = new Date();
  const monthHistory = history.filter((h) => {
    const d = new Date(h.ts);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  const wornThisMonth = monthHistory.length;
  const distinctPiecesWornThisMonth = new Set(monthHistory.flatMap((h) => h.pieceIds)).size;

  const occCounts = new Map<OccasionKey, number>();
  monthHistory.forEach((h) => {
    if (!h.occasion || h.occasion === "all") return;
    occCounts.set(h.occasion, (occCounts.get(h.occasion) || 0) + 1);
  });
  let topOccasion: OccasionKey | null = null;
  let topOccasionShort: string | null = null;
  let topOccasionShare: number | null = null;
  if (occCounts.size > 0 && monthHistory.length >= 3) {
    const [topKey, topCount] = [...occCounts.entries()].sort((a, b) => b[1] - a[1])[0];
    topOccasion = topKey;
    topOccasionShort = occasionShortLabel(topKey);
    topOccasionShare = Math.round((topCount / monthHistory.length) * 100);
  }

  return { wornThisMonth, distinctPiecesWornThisMonth, topOccasion, topOccasionShort, topOccasionShare, mois: now.getMonth() };
}

/**
 * PÉRIODE DU JOURNAL (12/10/2026, brief « Refonte UX du Journal ») : les trois bornes du sélecteur des chiffres clés.
 *   · "mois" : le mois civil en cours, du 1er à 00:00 (heure locale de l'appareil) ;
 *   · "trois_mois" : TROIS MOIS CIVILS, le mois en cours et les deux précédents (du 1er du mois d'il y a deux mois) — des mois entiers, pas
 *     « 90 jours glissants », pour que « ce mois-ci » soit toujours inclus dans « 3 mois » ;
 *   · "tout" : tout l'historique.
 * Borne basse INCLUSE, pas de borne haute : l'historique ne contient pas de tenue du futur. Une tenue du 1er à 00:00 locale appartient au
 * nouveau mois, jamais aux deux (aucun doublon au changement de mois). Le fuseau est celui de l'appareil, comme partout dans le Journal.
 */
export type PeriodeJournal = "mois" | "trois_mois" | "tout";

export function debutPeriode(periode: PeriodeJournal, now: Date = new Date()): number {
  if (periode === "tout") return -Infinity;
  const decalage = periode === "mois" ? 0 : 2;
  return new Date(now.getFullYear(), now.getMonth() - decalage, 1).getTime();
}

export function historiqueDansPeriode<T extends Pick<HistoryEntry, "ts">>(history: T[], periode: PeriodeJournal, now: Date = new Date()): T[] {
  const debut = debutPeriode(periode, now);
  const fin = now.getTime();
  return history.filter((h) => h.ts >= debut && h.ts <= fin);
}

export interface ChiffresPeriode {
  /** Tenues portées sur la période : une entrée d'historique = une tenue validée « je la porte » (jamais une tenue seulement proposée). */
  tenues: number;
  /** Pièces du DRESSING RÉEL portées au moins une fois sur la période. Une pièce ajoutée mais jamais portée n'y compte pas ; une suggestion de la capsule non plus. */
  piecesUtilisees: number;
  /** Taille du dressing réel. */
  totalDressing: number;
  /** Part (0-100, arrondie) du dressing portée sur la période. */
  part: number;
}

export function chiffresPeriode(dressing: Item[], history: HistoryEntry[], periode: PeriodeJournal, now: Date = new Date()): ChiffresPeriode {
  const entrees = historiqueDansPeriode(history, periode, now);
  const ids = new Set(dressing.map((i) => i.id));
  const portees = new Set(entrees.flatMap((h) => h.pieceIds).filter((id) => ids.has(id)));
  const totalDressing = ids.size;
  return { tenues: entrees.length, piecesUtilisees: portees.size, totalDressing, part: totalDressing ? Math.round((portees.size / totalDressing) * 100) : 0 };
}

export interface PartDressing {
  /** Clé de catégorie, ou "autre" pour une catégorie hors taxonomie (jamais perdue, jamais inventée). */
  cat: CategoryKey | "autre";
  libelle: string;
  nb: number;
  /** Pourcentage entier ; la somme des parts vaut toujours 100 (méthode du plus fort reste). */
  pct: number;
}

/**
 * « TON DRESSING EN CHIFFRES » : une pièce, une seule catégorie — le total est la somme des parts. Ordre : de la plus fournie à la moins
 * fournie, puis l'ordre de la taxonomie à égalité (déterministe). Les pourcentages sont arrondis par la méthode du plus fort reste : arrondis
 * un à un, trois parts égales donneraient 33 + 33 + 33 = 99 %.
 */
export function repartitionDressing(items: Item[]): PartDressing[] {
  const compte = new Map<CategoryKey | "autre", number>();
  for (const it of items) {
    const cle = it.cat in CATLABEL ? it.cat : "autre";
    compte.set(cle, (compte.get(cle) ?? 0) + 1);
  }
  const ordre = new Map<CategoryKey | "autre", number>(CATS.map(([k], i) => [k, i]));
  ordre.set("autre", CATS.length);
  const lignes = [...compte.entries()]
    .map(([cat, nb]) => ({ cat, nb, libelle: cat === "autre" ? "Autres" : CATLABEL[cat], exact: (nb / items.length) * 100 }))
    .sort((a, b) => b.nb - a.nb || ordre.get(a.cat)! - ordre.get(b.cat)!);
  const bases = lignes.map((l) => Math.floor(l.exact));
  let reste = 100 - bases.reduce((a, b) => a + b, 0);
  const parReste = lignes.map((l, i) => ({ i, f: l.exact - bases[i] })).sort((a, b) => b.f - a.f || a.i - b.i);
  for (const { i } of parReste) {
    if (reste <= 0) break;
    bases[i] += 1;
    reste -= 1;
  }
  return lignes.map((l, i) => ({ cat: l.cat, libelle: l.libelle, nb: l.nb, pct: bases[i] }));
}

/**
 * LA PART CHOISIE DANS L'ANNEAU DU JOURNAL (15/10/2026, « rendre le camembert interactif ») — ce que dit le détail sous l'anneau,
 * tiré de la MÊME part que l'arc et la légende (repartitionDressing) : jamais un second calcul. Le titre est le libellé pluriel de
 * la taxonomie (CATS : « Hauts », « Vestes & blazers ») ; « Autres » reste « Autres ».
 */
export function detailPartDressing(part: PartDressing): { titre: string; sousTitre: string } {
  const pluriel = part.cat === "autre" ? "Autres" : CATS.find(([k]) => k === part.cat)?.[2] ?? part.libelle;
  return { titre: pluriel, sousTitre: `${part.nb} ${part.nb > 1 ? "pièces" : "pièce"} · ${part.pct} % du dressing` };
}

/**
 * Le filtre du Dressing pour « Voir les pièces » d'une part : la catégorie exacte, et le retour au Journal. « Autres » (catégorie
 * hors taxonomie) n'a pas de filtre possible : null, et l'action n'est pas proposée.
 */
export function filtrePourPart(part: PartDressing): FiltrePieces | null {
  if (part.cat === "autre") return null;
  return { libelle: detailPartDressing(part).titre, categories: [part.cat], retour: "journal" };
}

/**
 * « TON STYLE CE MOIS-CI » (carte éditoriale du Journal, 26/09/2026) : pour
 * quelle occasion les tenues du mois ont surtout été pensées, en NOMBRES
 * ABSOLUS — « 5 / 7 », jamais « 71 % », plus honnête sur un petit volume.
 *
 * Mêmes données et même seuil que journalInsights (mois civil en cours,
 * 3 tenues au moins), avec deux cas qu'il ne distinguait pas :
 *   · "sans_occasion" : assez de tenues, mais aucune n'a d'occasion notée ;
 *   · "egalite" : deux occasions ou plus à égalité en tête — aucune ne
 *     « domine », la carte ne l'affirme donc pas.
 * `majorite` dit si l'occasion dépasse la moitié des tenues : c'est ce qui
 * autorise « domine » plutôt que « arrive en tête ».
 */
/**
 * Une pièce se porte-t-elle dans la saison en cours ? Même règle que la
 * capsule et le filtre saisonnier du moteur (capsuleSeasonBucket) : sa
 * saison est celle du moment, ou « Toutes saisons ». Depuis le 27/09/2026,
 * une pièce qui porte ses quatre saisons est jugée sur elles (estDeSaison,
 * contexte de la saison calendaire) ; les autres, à l'identique.
 */
export function deLaSaisonEnCours(item: Item, now: number = Date.now()): boolean {
  return estDeSaison(item, contexteCapsule(saisonCalendairePour(new Date(now))));
}

/** Nouveaux looks enregistrés (Créer un look) ce mois-ci — distinct des tenues portées : ne compte que les looks explicitement sauvegardés. */
export function newLooksThisMonth(savedLooks: SavedLook[]): number {
  const now = new Date();
  return savedLooks.filter((l) => {
    const d = new Date(l.createdAt);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;
}

/** Nombre de tenues portées par jour sur les `days` derniers jours (aujourd'hui inclus), du plus ancien au plus récent — pour un sparkline d'activité réelle, jamais de série inventée. */
export function dailyActivity(history: HistoryEntry[], days = 10): number[] {
  const todayMid = new Date();
  todayMid.setHours(0, 0, 0, 0);
  const counts = new Array(days).fill(0);
  history.forEach((h) => {
    const d = new Date(h.ts);
    d.setHours(0, 0, 0, 0);
    const diff = Math.round((todayMid.getTime() - d.getTime()) / 864e5);
    if (diff >= 0 && diff < days) counts[days - 1 - diff] += 1;
  });
  return counts;
}

export interface MostWornPiece {
  item: Item;
  count: number;
}

/** Top des pièces les plus portées (recette 23/08/2026, Top 3) — classées par fréquence réelle depuis l'historique, sans seuil minimum : sur une capsule jeune, exiger 2 ports laissait le Top vide ou clairsemé. */
export function mostWornPieces(history: HistoryEntry[], pool: Item[], limit = 3): MostWornPiece[] {
  const counts = wearCounts(history);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id, count]) => {
      const item = pool.find((i) => i.id === id);
      return item ? { item, count } : null;
    })
    .filter((x): x is MostWornPiece => Boolean(x));
}

/**
 * Début de la saison calendaire de `maintenant` (même découpage, au mois près, que `saisonCalendairePour` : hiver = décembre à février,
 * printemps = mars à mai, été = juin à août, automne = septembre à novembre). En janvier ou février, l'hiver a commencé le 1er décembre
 * de l'année d'avant.
 */
export function debutDeSaison(maintenant: Date): Date {
  const m = maintenant.getMonth();
  const annee = maintenant.getFullYear();
  if (m === 11) return new Date(annee, 11, 1);
  if (m <= 1) return new Date(annee - 1, 11, 1);
  const premierMois = m <= 4 ? 2 : m <= 7 ? 5 : 8;
  return new Date(annee, premierMois, 1);
}

/**
 * Les pièces les plus portées DEPUIS LE DÉBUT DE LA SAISON EN COURS (11/10/2026, demandé : « celles par saison et non de manière
 * générale »). Avant, le classement comptait tout l'historique : un sac porté en été restait en tête en automne. Même règle que
 * mostWornPieces (fréquence réelle, sans seuil minimum), sur les seules tenues portées depuis le début de la saison calendaire ; les
 * nombres de ports affichés sont ceux de la saison. Une saison sans tenue portée rend une liste vide : la section ne s'affiche pas.
 */
export function mostWornPiecesDeSaison(history: HistoryEntry[], pool: Item[], maintenant: Date = new Date(), limit = 3): MostWornPiece[] {
  const debut = debutDeSaison(maintenant).getTime();
  return mostWornPieces(history.filter((h) => h.ts >= debut && h.ts <= maintenant.getTime()), pool, limit);
}

/**
 * LES PIÈCES FÉTICHES SUR UNE PÉRIODE CHOISIE (14/10/2026, arbitrage de la propriétaire : un sélecteur de période plutôt que la seule
 * saison). « saison » : la saison calendaire en cours (mostWornPiecesDeSaison, comportement d'avant) ; « mois », « trois_mois », « tout » :
 * les mêmes bornes que les chiffres clés du Journal (historiqueDansPeriode). Même classement partout (mostWornPieces).
 */
export type PeriodeFetiches = "saison" | PeriodeJournal;
export function mostWornPiecesPeriode(history: HistoryEntry[], pool: Item[], periode: PeriodeFetiches, maintenant: Date = new Date(), limit = 3): MostWornPiece[] {
  if (periode === "saison") return mostWornPiecesDeSaison(history, pool, maintenant, limit);
  return mostWornPieces(historiqueDansPeriode(history, periode, maintenant), pool, limit);
}

/** « de l'automne », « du printemps »… pour le titre de la section. */
export function deLaSaison(saison: CapsuleSeason): string {
  return saison === "Printemps" ? "du printemps" : saison === "Été" ? "de l'été" : saison === "Automne" ? "de l'automne" : "de l'hiver";
}

/**
 * Nom court d'une pièce, pour les vignettes étroites (vitrine « Tes pièces
 * fétiches », 26/09/2026 : trois cartes sur une ligne, ~85 px de large à
 * 320 px). Les noms du vestiaire donnent parfois deux appellations séparées
 * par « / » (« Sandales plates / Tropéziennes », « Panier / Sac en rafia ») :
 * on garde la première, l'image dit le reste. Sans « / », le nom est rendu
 * tel quel — la troncature sur deux lignes reste à la charge de l'affichage.
 */
export function nomCourtPiece(nom: string): string {
  const premier = premiereAppellation(nom);
  return premier || nom.trim();
}

export type JournalPeriod = "today" | "yesterday" | "week" | "earlier";

export interface JournalEntry {
  id: string;
  ts: number;
  /** « 25 septembre », avec l'année si ce n'est pas l'année en cours. */
  jour: string;
  rel: string;
  period: JournalPeriod;
  hasOccasion: boolean;
  occLabel: string;
  occasion: OccasionKey;
  summary: string;
  swatches: Item[];
  pieceIds: number[];
}

/**
 * Liste plate des tenues portées, la plus récente en premier, groupable par
 * période (today/yesterday/week/earlier — recette 23/08/2026). Les entrées
 * dont aucune pièce ne se résout dans le pool (données incomplètes, ex.
 * pièce supprimée depuis) sont exclues plutôt que d'occuper une card vide.
 */
export function journalEntries(history: HistoryEntry[], pool: Item[]): JournalEntry[] {
  const todayMid = new Date();
  todayMid.setHours(0, 0, 0, 0);
  return [...history]
    .sort((a, b) => b.ts - a.ts)
    .map((h) => {
      const d = new Date(h.ts);
      const dMid = new Date(d);
      dMid.setHours(0, 0, 0, 0);
      const diff = Math.round((todayMid.getTime() - dMid.getTime()) / 864e5);
      const rel = diff <= 0 ? "Aujourd'hui" : diff === 1 ? "Hier" : DAYS_SHORT[d.getDay()] + " " + d.getDate() + " " + MONTHS[d.getMonth()];
      const period: JournalPeriod = diff <= 0 ? "today" : diff === 1 ? "yesterday" : diff <= 6 ? "week" : "earlier";
      const pcs = h.pieceIds.map((id) => pool.find((i) => i.id === id)).filter(Boolean) as Item[];
      const jour = d.getDate() + " " + MONTHS[d.getMonth()] + (d.getFullYear() !== todayMid.getFullYear() ? " " + d.getFullYear() : "");
      const occ = h.occasion && h.occasion !== "all" ? OCC_LABELS[h.occasion] : "";
      return {
        id: h.id,
        ts: h.ts,
        jour,
        rel,
        period,
        hasOccasion: !!occ,
        occLabel: occ,
        occasion: h.occasion || "all",
        summary: pcs.map((p) => p.name).join(" · "),
        swatches: pcs,
        pieceIds: [...h.pieceIds],
      };
    })
    .filter((e) => e.swatches.length > 0);
}

/**
 * Le pool de génération : ce que le moteur a le droit de proposer aujourd'hui.
 *
 * RÈGLE DE BASE, inchangée — les vraies affaires priment. Catégorie par
 * catégorie : dès que l'utilisatrice possède au moins une pièce, ce sont les
 * siennes qui servent, et les suggestions du catalogue s'effacent. Une femme
 * qui a rentré cinq hauts ne veut pas qu'on lui propose un sixième haut
 * qu'elle n'a pas.
 *
 * LE DÉFAUT QUE CETTE FONCTION CORRIGE (mesuré le 10/09/2026, signalé :
 * « pourquoi je n'ai pas de tenues de sport »). Cette règle est TOUT OU RIEN.
 * Posséder un seul haut écarte tous les hauts du catalogue, y compris le seul
 * qui servait une occasion que l'utilisatrice ne couvre pas encore. Croisé
 * avec `FORMALITY_FALLBACK_CHAIN`, où le sport est la seule occasion sans
 * repli, l'effet mesuré est net : sur les dix occasions, neuf restent à 100 %
 * de tenue et le sport tombe de 100 % à 0 %. Pas dégradé — perdu, et perdu
 * au moment précis où l'app devient la sienne.
 *
 * LA COMPLÉTION. Quand `completerPourOccasion` est fourni, une catégorie dont
 * AUCUNE pièce réelle ne déclare cette occasion se voit rendre les pièces du
 * catalogue qui, elles, la déclarent. Trois limites tiennent le correctif
 * étroit :
 *
 *   · par catégorie — celles que les vraies pièces savent servir ne changent
 *     pas d'un iota ;
 *   · pour cette occasion seulement — on n'ajoute jamais une pièce qui ne la
 *     déclare pas ;
 *   · en complément, jamais en remplacement — les pièces réelles restent
 *     toutes dans le pool et gardent leurs chances au tirage.
 *
 * Sans le paramètre, le comportement est exactement celui d'avant : c'est ce
 * qui permet de mesurer les deux bras dans une même exécution, sur le même
 * pool, sans dupliquer le pipeline (règle d'audit, AGENTS.md).
 */
export function composeWardrobePool(
  items: Item[],
  capsule: Item[],
  cats: readonly CategoryKey[],
  options?: {
    completerPourOccasion?: OccasionKey | null;
    /**
     * LA CAPSULE AVANT LE RELÂCHEMENT (28/09/2026, signalé : une robe déclarée
     * Sortie / Date / Cérémonie proposée pour « Travail / Bureau », capture à
     * l'appui). Deux trous de la complétion, que ces deux options referment :
     *
     *   · `saison` — une pièce réelle qui déclare l'occasion mais n'est pas de
     *     saison aujourd'hui (le filtre saisonnier du moteur l'écartera)
     *     bloquait quand même la complétion de sa catégorie. Un haut de
     *     travail en lin, un 17° de septembre, suffisait à priver la catégorie
     *     de tout secours ; le moteur, sans haut régulier, avait alors le
     *     droit de prendre une robe en relâchant l'occasion. Elle ne compte
     *     plus comme « utilisable » que si elle est aussi de saison.
     *   · `exclureHorsOccasion` — une pièce RÉELLE qui déclare explicitement
     *     d'autres occasions n'entre plus dans le pool de celle-ci. Le moteur
     *     ne s'en servait qu'en abandonnant l'occasion (barreaux 2 et 3 de
     *     poolFor) : c'est exactement la robe de la capture. Ce sont désormais
     *     les pièces de la capsule adaptées à l'occasion qui prennent le
     *     relais. Une pièce sans occasion déclarée reste (la formalité décide,
     *     comme avant), et les pièces du catalogue ne sont pas touchées.
     *
     * Absentes, le comportement est exactement celui d'avant : c'est ce qui
     * permet de mesurer les deux bras dans une même exécution.
     */
    saison?: ContexteSaisonnier | null;
    exclureHorsOccasion?: boolean;
    /**
     * LES PIÈCES DE LA SAISON CONCERNÉE (28/09/2026, demandé : « elle doit
     * proposer les chaussures de la saison concernée, quitte à privilégier
     * des chaussures de la capsule »). Une catégorie dont AUCUNE pièce réelle
     * n'est de cette saison — des bottines seules pour des idées d'été — se
     * voit rendre les pièces de la capsule qui en sont. Les pièces réelles
     * restent : le filtre saisonnier du moteur les écarte de lui-même tant
     * qu'une pièce de saison existe. Absent : comportement d'origine.
     */
    completerPourSaison?: ContexteSaisonnier | null;
    /**
     * LA PIÈCE ADAPTÉE À L'OCCASION D'ABORD (14/10/2026, demandé : « il faut surtout pousser la pièce adaptée à l'occasion »). Une
     * catégorie dont aucune pièce réelle n'est ADAPTÉE (`adapteeALOccasion`) alors que la capsule en a une : les pièces de la capsule
     * adaptées prennent la place des pièces réelles qui ne le sont pas. Exige `completerPourOccasion`. Absent : comportement d'avant.
     */
    pieceAdaptee?: boolean;
    /** Le genre du profil (01/11/2026) : en soirée, les chaussures adaptées d'une femme sont habillées (R-S25). Absent : comme avant. */
    genre?: string | null;
    /** Le mode de travail (04/12/2026) : en Télétravail, les chaussures adaptées sont des chaussons (R-B13). Absent : comme avant. */
    workMode?: WorkMode | null;
    /** La température du jour (04/12/2026) : par grand froid, les chaussures adaptées sont des bottines ou des bottes (R-S35). Absente : comme avant. */
    temperature?: number | null;
    /**
     * DES CHAUSSURES PORTABLES (11/12/2026, demandé : « si les chaussures du dressing ne sont pas adaptées il faut les remplacer par
     * celles de la capsule »). Reproduit sur un compte réel : des cuissardes et des sandales d'été, et la tenue du jour partait sans
     * chaussures quatre fois sur sept occasions. Quand AUCUNE paire du dressing n'est portable ce jour-là (chaussuresPortables), la
     * catégorie se compose comme pour un dressing sans chaussures : celles de la capsule. Absent : comportement d'avant.
     */
    chaussuresPortables?: boolean;
    /** Pour une fête en intérieur (édition fêtes) : des sandales à talons noires restent portables (sandalesNoiresEnInterieurFestif). */
    sandalesNoiresFestives?: boolean;
  }
): Item[] {
  const saisonConcernee = options?.completerPourSaison ?? null;
  const base = composerParOccasion(items, capsule, cats, options);
  if (!saisonConcernee) return base;
  return cats.flatMap((cat) => {
    const deLaCategorie = base.filter((i) => i.cat === cat);
    const reelles = deLaCategorie.filter((i) => !isCatalogId(i.id));
    if (!reelles.length || deLaCategorie.some((i) => estDeSaison(i, saisonConcernee))) return deLaCategorie;
    const deSaison = capsule.filter((i) => i.cat === cat && !deLaCategorie.some((d) => d.id === i.id) && estDeSaison(i, saisonConcernee));
    return [...deLaCategorie, ...deSaison];
  });
}

/**
 * Une pièce ADAPTÉE à l'occasion (14/10/2026) — au-delà de l'occasion déclarée, ce que le moteur préfère déjà pour elle :
 *   · Voyage (R-S19) : des baskets pour les chaussures, une formalité ≤ 1 et pas de denim pour les vêtements ;
 *   · une occasion qui a ses types de chaussures (R-S16, OCCASION_STYLE_PREFS : cérémonie…) : l'un de ces types.
 * Toute autre pièce est adaptée : rien n'est inventé là où le moteur n'a pas de préférence.
 */
/** R-S35 (04/12/2026) : le grand froid décide des chaussures adaptées — hors Sport, hors maison, hors soirée d'une femme (R-S25). */
function grandFroidPourLesChaussures(occasion: OccasionKey, genre?: string | null, workMode?: WorkMode | null, temperature?: number | null): boolean {
  return temperature != null && temperature <= SEUIL_GRAND_FROID && occasion !== "sport" && !estContexteMaison(occasion, workMode ?? undefined) && !(occasion === "soiree" && genre === "femme");
}
export function adapteeALOccasion(i: Item, occasion: OccasionKey, genre?: string | null, workMode?: WorkMode | null, temperature?: number | null): boolean {
  // PAR GRAND FROID, DES BOTTINES OU DES BOTTES (04/12/2026, R-S35) : sans quoi des ballerines du dressing gardaient la catégorie et la
  // capsule ne prêtait pas ses bottines, que le moteur exige à 5° et moins.
  if (i.cat === "chaussures" && grandFroidPourLesChaussures(occasion, genre, workMode, temperature)) return estChaussureDeGrandFroid(i);
  // À LA MAISON, DES CHAUSSONS (04/12/2026, signalé en Télétravail : « pourquoi je n'ai pas de chaussures proposées d'office ? »). Le
  // moteur n'y admet que des chaussures d'intérieur (R-B13, estContexteMaison) ; les paires du dressing, adaptées au « Travail »,
  // gardaient pourtant la catégorie, la capsule ne prêtait pas ses chaussons, et le moteur écartait tout : la tenue partait sans
  // chaussures, avec les chaussons en simple suggestion. Même critère que R-B13, donc Cocooning compris.
  if (i.cat === "chaussures" && estContexteMaison(occasion, workMode ?? undefined)) return i.shoeType === "Chaussures d'intérieur";
  // R-S25 (01/11/2026) : en soirée, des chaussures habillées pour une femme — la capsule relaie un dressing qui n'en a pas.
  if (occasion === "soiree" && genre === "femme" && i.cat === "chaussures") return chaussureHabillee(i);
  if (occasion === "voyage") {
    if (i.cat === "chaussures") return i.shoeType === "Baskets" || formalityOf(i) === 0;
    return VETEMENTS.includes(i.cat) ? formalityOf(i) <= 1 && !estDenim(i) : true;
  }
  const types = OCCASION_STYLE_PREFS[occasion]?.shoeTypes;
  if (i.cat === "chaussures" && types?.length) return Boolean(i.shoeType && types.includes(i.shoeType));
  return true;
}
/** L'occasion a-t-elle une préférence pour cette catégorie (celles que lit adapteeALOccasion) ? */
function aUnePreference(cat: CategoryKey, occasion: OccasionKey, genre?: string | null, workMode?: WorkMode | null, temperature?: number | null): boolean {
  if (cat === "chaussures" && grandFroidPourLesChaussures(occasion, genre, workMode, temperature)) return true;
  if (cat === "chaussures" && estContexteMaison(occasion, workMode ?? undefined)) return true;
  if (occasion === "soiree" && genre === "femme" && cat === "chaussures") return true;
  if (occasion === "voyage") return cat === "chaussures" || VETEMENTS.includes(cat);
  return cat === "chaussures" && Boolean(OCCASION_STYLE_PREFS[occasion]?.shoeTypes?.length);
}
/** Des chaussures adaptées à un trajet (des baskets) : éligibles en Voyage quelles que soient les occasions déclarées. */
function bonnesPourLeTrajet(i: Item, occasion: OccasionKey): boolean {
  return occasion === "voyage" && i.cat === "chaussures" && adapteeALOccasion(i, occasion);
}
const VETEMENTS: CategoryKey[] = ["haut", "pull", "veste", "manteau", "pantalon", "jean", "jupe", "short", "robe", "combinaison"];

function composerParOccasion(
  items: Item[],
  capsule: Item[],
  cats: readonly CategoryKey[],
  options?: { completerPourOccasion?: OccasionKey | null; saison?: ContexteSaisonnier | null; exclureHorsOccasion?: boolean; pieceAdaptee?: boolean; genre?: string | null; workMode?: WorkMode | null; temperature?: number | null; chaussuresPortables?: boolean; sandalesNoiresFestives?: boolean }
): Item[] {
  const occasion = options?.completerPourOccasion ?? null;
  const saison = options?.saison ?? null;
  return cats.flatMap((cat) => {
    const reelles = items.filter((i) => i.cat === cat);
    if (!reelles.length) return capsule.filter((i) => i.cat === cat);
    if (cat === "chaussures" && options?.chaussuresPortables && saison && !reelles.some((i) => chaussurePortable(i, saison))) return capsule.filter((i) => i.cat === cat);
    // LES COLLANTS DE LA CAPSULE RESTENT (05/11/2026, R-B19 bis) : une ceinture ou un foulard du dressing remplaçait TOUS les accessoires de
    // la capsule, collants compris, et une robe à 6 °C partait sans collants faute d'en trouver dans le pool. Sans collants au dressing, ceux
    // de la capsule restent disponibles ; le moteur ne les pose que quand la règle les demande, ou comme un accessoire parmi d'autres.
    const collantsCapsule =
      cat === "accessoire" && !reelles.some((i) => i.accessoireType === "Collants") ? capsule.filter((i) => i.cat === cat && i.accessoireType === "Collants") : [];
    if (collantsCapsule.length) return [...composerUneCategorie(cat, reelles), ...collantsCapsule];
    return composerUneCategorie(cat, reelles);
  });

  /**
   * Une paire PORTABLE ce jour-là : de saison (ou sandales à talons noires d'une fête en intérieur), pas une chaussure d'été sous 15°
   * (R-B22), et pas des cuissardes sans aucun bas court de saison pour les porter (R-S32). Les règles du moteur, lues ici pour savoir
   * si le dressing peut chausser la tenue ; le moteur les applique ensuite lui-même.
   */
  function chaussurePortable(i: Item, saison: ContexteSaisonnier): boolean {
    // Des sandales à talons noires en soirée, pour une femme (R-B22 bis, 11/12/2026 : avec des collants sous une jupe, sinon avec un pantalon) ;
    // des sandales noires pour une fête en intérieur.
    const festive =
      (Boolean(options?.sandalesNoiresFestives) && estSandaleNoireAtalons(i)) ||
      (occasion === "soiree" && options?.genre === "femme" && estSandaleNoireAtalons(i));
    if (!festive && !estDeSaison(i, saison)) return false;
    const temperature = options?.temperature ?? null;
    if (!festive && temperature != null && temperature < SEUIL_CHAUSSURES_D_ETE && estChaussureDEte(i)) return false;
    if (estCuissarde(i)) return [...items, ...capsule].some((b) => basCourt(b) && estDeSaison(b, saison));
    return true;
  }

  function composerUneCategorie(cat: CategoryKey, reelles: Item[]): Item[] {
    if (!occasion) return reelles;
    // Des baskets pour un trajet (14/10/2026, demandé : « pour le voyage on privilégie des baskets ») : les baskets du dressing restent
    // éligibles en Voyage même déclarées pour d'autres occasions — l'app leur pré-suggère « Quotidien » et « Sport », pas « Voyage », et
    // elles étaient écartées de tous les trajets au profit de chaussures moins confortables.
    const declaree = (i: Item) => !i.occasion?.length || i.occasion.includes(occasion) || bonnesPourLeTrajet(i, occasion);
    const genre = options?.genre ?? null;
    const workMode = options?.workMode ?? null;
    const temperature = options?.temperature ?? null;
    // Des chaussons à la maison (04/12/2026) : déclarés pour le seul Cocooning, ils restent bons pour le télétravail (comme
    // declaredOccasionOk dans le moteur, 02/12/2026).
    const declareeOuChausson = (i: Item) => declaree(i) || (i.cat === "chaussures" && i.shoeType === "Chaussures d'intérieur" && estContexteMaison(occasion, workMode ?? undefined));
    const gardees = options?.exclureHorsOccasion ? reelles.filter((i) => isCatalogId(i.id) || declareeOuChausson(i)) : reelles;
    const utilisable = (i: Item) => occasionsOf(i).includes(occasion) && (!saison || estDeSaison(i, saison));
    // Adaptée ET de saison ; sans occasion déclarée (la plupart des chaussures du catalogue), c'est son adéquation qui la justifie — une
    // pièce déclarée pour d'AUTRES occasions, non. Le même critère pour le dressing et pour la capsule.
    const convient = (i: Item) => declareeOuChausson(i) && (!saison || estDeSaison(i, saison)) && adapteeALOccasion(i, occasion, genre, workMode, temperature);
    // Seulement là où l'occasion a une préférence : ailleurs, le relais de la capsule reste celui d'avant.
    const adaptation = options?.pieceAdaptee && aUnePreference(cat, occasion, genre, workMode, temperature);
    if (adaptation && !gardees.some(convient)) {
      const adaptees = capsule.filter((i) => i.cat === cat && !gardees.some((r) => r.id === i.id) && convient(i));
      if (adaptees.length) return [...gardees.filter((i) => adapteeALOccasion(i, occasion, genre, workMode, temperature)), ...adaptees];
    }
    // Une pièce du dressing qui convient suffit : la capsule ne vient pas la concurrencer.
    if (adaptation && gardees.some(convient)) return gardees;
    if (gardees.some(utilisable)) return gardees;
    const secours = capsule.filter(
      (i) => i.cat === cat && !gardees.some((r) => r.id === i.id) && occasionsOf(i).includes(occasion)
    );
    // Rien d'adapté nulle part, ni chez elle ni dans la capsule : on rend ses
    // pièces écartées plutôt que de vider la catégorie. Le moteur retombe
    // alors sur son relâchement d'occasion, qu'il signale (occasionRelachee)
    // — une tenue annoncée comme élargie vaut mieux que pas de tenue.
    if (!secours.length) return reelles;
    return [...gardees, ...secours];
  }
}

/**
 * MESSAGE ENVOYÉ À UN PROCHE pour lui demander son avis sur la tenue du jour
 * (23/09/2026) — les quatre déclarations qui suivent en forment le tout.
 *
 * Écrit ici, pas dans l'écran, pour une raison précise : c'est
 * la seule chose de cette fonctionnalité qui soit testable hors rendu, et
 * c'est aussi la seule qui puisse être FAUSSE sans que rien ne plante — un
 * message qui décrirait une autre tenue que celle affichée.
 *
 * Construit depuis les pièces réellement composées, jamais depuis un
 * libellé recopié. Chaque partie est omise si sa donnée manque plutôt que
 * remplacée par un défaut : une météo inventée dans un message envoyé à
 * quelqu'un est pire qu'une météo absente.
 *
 * Aucune mention de provenance dressing/capsule : le proche n'a pas à savoir
 * ce que l'utilisatrice possède déjà, et la question posée est vestimentaire,
 * pas patrimoniale.
 */
export interface OpinionMessageParts {
  /** Signature d'ouverture : « Capsela ». */
  marque: string;
  /** « Angela te demande ton avis sur sa tenue. » — sans prénom : « On te demande ton avis sur cette tenue. » */
  demande: string;
  /** « Capsela lui propose cette tenue pour l’occasion « Quotidien · Décontracté » : » — sans occasion, sans elle. */
  contexte: string;
  /** Un nom de pièce par entrée, SANS la puce — elle appartient au rendu. */
  pieces: string[];
  /** « Météo : 19 °C · Nuageux » — null quand aucune température fiable n'existe. */
  meteo: string | null;
  /** La question, toujours. */
  question: string;
  /** Où répondre : dans la conversation même, jamais dans Capsela. */
  relance: string;
  /** Signature de fin : « Tenue imaginée avec Capsela. » */
  signature: string;
}

/** Le nom de marque tel qu'il apparaît dans le message. */
export const MARQUE_CAPSELA = "Capsela";

/**
 * Les PARTIES du message, avant mise en forme.
 *
 * POURQUOI LES PARTIES ET PAS UN DÉCOUPAGE DU TEXTE (23/09/2026). Le risque de
 * cet écran n'est pas qu'il soit laid, c'est qu'il affiche autre chose que ce
 * qu'il envoie. Un composant qui re-fendrait la chaîne sur "\n" serait une
 * SECONDE implémentation du format, libre de dériver. Ici la chaîne est
 * construite À PARTIR des parties : les deux ne peuvent pas diverger.
 *
 * UN MESSAGE AUTONOME (27/09/2026, brief « Avis d’un proche »). Le proche le
 * lit hors de Capsela : il doit comprendre qui demande, que Capsela a proposé
 * la tenue, pour quelle occasion, et qu'il suffit de répondre dans la
 * conversation. Aucun lien ni bouton vers Capsela — la réponse ne revient pas
 * dans l'application.
 *
 * ARBITRAGES du 27/09/2026 par rapport à l'exemple du brief :
 *   · PAS D'EMOJI : la prévisualisation est affichée telle quelle dans
 *     l'écran, et la règle du projet exclut les emojis de l'interface ; le
 *     message et son aperçu devant être identiques, aucun des deux n'en porte.
 *   · « pour l’occasion « … » » plutôt que « pour son « … » » : juste quelle
 *     que soit l'occasion (« sa Soirée » ne l'est pas).
 *   · « Elle hésite encore » devient une relance sans genre — l'application
 *     s'adresse aussi aux hommes, et aucun accord n'est déduit du profil.
 *   · « Météo : » introduit la ligne météo, que l'emoji annonçait.
 */
export function buildOpinionMessageParts(args: {
  pieces: Item[];
  occasion: OccasionKey;
  temp: number | null | undefined;
  conditionMeteo: string | null | undefined;
  /** Prénom du profil ; vide ou absent : formule sans prénom. Seul le premier mot est gardé. */
  prenom?: string | null;
  /** Tenue planifiée : « pour samedi 4 octobre ». Absent : la tenue du jour. */
  moment?: string | null;
}): OpinionMessageParts {
  const { pieces, occasion, temp, conditionMeteo } = args;
  const prenom = args.prenom?.trim().split(/\s+/)[0] || null;
  const moment = args.moment?.trim() ? ` ${args.moment.trim()}` : "";
  const occasionLibelle = occasion !== "all" ? OCC_LABELS[occasion] : null;
  const temperature = temp != null && Number.isFinite(temp) ? degresUnite(temp, undefined, "\u00a0") : null;
  const condition = conditionMeteo?.trim() || null;

  return {
    marque: MARQUE_CAPSELA,
    demande: prenom ? `${prenom} te demande ton avis sur sa tenue${moment}.` : `On te demande ton avis sur cette tenue${moment}.`,
    contexte: `Capsela ${prenom ? "lui " : ""}propose cette tenue${occasionLibelle ? ` pour l\u2019occasion «\u00a0${occasionLibelle}\u00a0»` : ""}\u00a0:`,
    pieces: pieces.map((p) => p.name),
    meteo: temperature ? `Météo : ${condition ? `${temperature} · ${condition}` : temperature}` : null,
    question: "Tu en penses quoi ?",
    relance: prenom ? "Un mot suffit : réponds-lui directement ici." : "Un mot suffit : réponds directement ici.",
    signature: `Tenue imaginée avec ${MARQUE_CAPSELA}.`,
  };
}

/** Le message tel qu'il PART — assemblé depuis les parties, jamais à côté d'elles. */
export function formatOpinionMessage(parts: OpinionMessageParts): string {
  const lignes = [parts.marque, "", parts.demande, "", parts.contexte, ...parts.pieces.map((n) => `• ${n}`)];
  if (parts.meteo) lignes.push("", parts.meteo);
  lignes.push("", parts.question, parts.relance, "", parts.signature);
  return lignes.join("\n");
}

/** Le message complet, en une fois — forme d'appel historique, conservée. */
export function buildOpinionMessage(args: Parameters<typeof buildOpinionMessageParts>[0]): string {
  return formatOpinionMessage(buildOpinionMessageParts(args));
}


/**
 * LE POOL DU MOTEUR POUR UNE TENUE PLANIFIÉE : le dressing d'abord, complété — catégorie par catégorie — par les pièces de la capsule de la
 * saison de la date quand le dressing n'a rien de convenable pour l'occasion et la saison ; un plan « dressing seul » ne reçoit que le
 * dressing. Sorti de Planifier (composerTenuePlan) le 12/10/2026 pour que l'adaptation d'un look à la météo prévue prenne ses pièces dans
 * LE MÊME pool que celui qui a composé le look (« pour compléter une tenue, on peut faire appel aux pièces de la capsule de la saison en
 * cours en plus du dressing : c'est déjà implémenté »).
 */
export function poolDePlanification(e: {
  items: Item[];
  capsule: Item[];
  occasion: OccasionKey;
  dressingSeul: boolean;
  meteo: Weather;
  categories: CategoryKey[];
  genre?: string | null;
  workMode?: WorkMode | null;
  /** Mesure seulement (11/12/2026) : reproduit le pool d'avant le remplacement des chaussures non portables. */
  sansChaussuresPortables?: boolean;
  /** Une fête en intérieur (édition fêtes) : des sandales à talons noires restent portables. */
  sandalesNoiresFestives?: boolean;
}): Item[] {
  // Le genre (24/11/2026, signalé : vernissage sans chaussures, une paire de babies et des sandales au dressing) : en soirée, les
  // chaussures ADAPTÉES d'une femme sont habillées (R-S25). Sans lui, les babies comptaient comme adaptées, la capsule ne prêtait pas
  // ses escarpins, et le moteur — qui, lui, applique R-S25 — n'avait plus aucune paire. La tenue du jour le passait déjà (store.tsx).
  return e.dressingSeul
    ? e.items
    : composeWardrobePool(e.items, e.capsule, e.categories, { completerPourOccasion: e.occasion, saison: e.meteo, exclureHorsOccasion: true, completerPourSaison: e.meteo, pieceAdaptee: true, genre: e.genre ?? null, workMode: e.workMode ?? null, temperature: e.meteo.temp, chaussuresPortables: !e.sansChaussuresPortables, sandalesNoiresFestives: e.sandalesNoiresFestives });
}
