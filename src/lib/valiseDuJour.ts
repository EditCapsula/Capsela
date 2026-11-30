import { planningDeLaValise } from "./planningValise";
import { destinationDuJour, etapeDuJour } from "./etapesSejour";
import type { TenuePlanifiee } from "./planifier";
import { elementProgramme } from "./programmeValise";
import { joursDuSejour, lookAChaussuresEtSac, lookChezSoi, type LookValise } from "./valise";
import type { ValiseGardee } from "./valises";
import type { Item } from "./types";
import { estActiviteDeVacances, estPieceDeValise } from "./piecesDeValise";
import { lookContreLaMeteo, type MeteoDuLook } from "./meteoDuLook";

/*
 * LA VALISE FAIT LA TENUE DU JOUR PENDANT LE SÉJOUR (20/10/2026, demandé : « faire le lien entre les looks de valise et la tenue du jour »).
 *
 * Module pur. Entre le départ et le retour d'une valise, le jour consulté a déjà ses looks : ceux que la valise répartit jour par jour
 * (planningDuProgramme, l'onglet Looks). On les rend sous la forme d'une tenue planifiée VIRTUELLE — jamais enregistrée — pour qu'ils
 * passent par le mécanisme qui fait déjà d'une tenue planifiée la tenue du jour (planDuJour.ts) :
 *   · le look de la JOURNÉE (à défaut, celui du trajet le jour du départ ou du retour) devient la tenue du jour ;
 *   · le look du SOIR est rappelé sous la tenue, comme un plan de soirée.
 * Une tenue que la personne a planifiée elle-même pour ce jour passe avant (le store la place en premier).
 *
 * Les looks retenus sont exactement ceux que l'écran Valise montre (mêmes filtres, même ordre) : le planning est le même des deux côtés.
 */

export const PREFIXE_PLAN_VALISE = "valise:";
export const estPlanValise = (id: string | null | undefined): boolean => !!id && id.startsWith(PREFIXE_PLAN_VALISE);

/** La valise du séjour en cours ce jour-là (départ ≤ jour ≤ retour) ; la plus proche du départ s'il y en a plusieurs. */
export function valiseDuJour(valises: readonly ValiseGardee[], jour: string): ValiseGardee | null {
  return [...valises].filter((v) => v.depart <= jour && jour <= v.retour).sort((a, b) => a.depart.localeCompare(b.depart))[0] ?? null;
}

/**
 * PAS SUR PLACE, PAS DE VALISE (24/11/2026, signalé : un look de spa à l'accueil, à Pantin par 5°, la valise étant ailleurs ; arbitré :
 * B). Aujourd'hui, entre le jour du départ et celui du retour (exclus : ces jours-là on voyage, le look du trajet vaut), une position
 * connue à plus de 50 km de la destination du jour dit que la personne n'est pas partie, ou est rentrée : la tenue du jour revient au
 * dressing et à la capsule. Position ou coordonnées de la destination inconnues : la valise s'applique, comme avant. La valise reste
 * entière à son écran. ARBITRAGE ÉDITORIAL (le seuil de 50 km).
 */
export const DISTANCE_SUR_PLACE_KM = 50;

/** La distance à vol d'oiseau entre deux points, en kilomètres (formule de haversine). Pure. */
export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Les coordonnées de la destination de ce jour (l'étape d'un road trip, sinon le lieu de la valise), ou null. */
export function coordonneesDuJour(v: Pick<ValiseGardee, "etapes" | "lieu">, jour: string): { lat: number; lon: number } | null {
  const etape = v.etapes?.length ? etapeDuJour(v.etapes, jour) : null;
  const c = etape ? (etape.lat != null && etape.lon != null ? { lat: etape.lat, lon: etape.lon } : null) : v.lieu ? { lat: v.lieu.lat, lon: v.lieu.lon } : null;
  return c && Number.isFinite(c.lat) && Number.isFinite(c.lon) ? c : null;
}

/** Vrai quand la position du jour dit que la personne n'est pas à la destination de la valise (règle ci-dessus). */
export function loinDeLaValise(v: Pick<ValiseGardee, "depart" | "retour" | "etapes" | "lieu">, jour: string, position: { lat: number; lon: number } | null): boolean {
  if (!position || !(v.depart < jour && jour < v.retour)) return false;
  const destination = coordonneesDuJour(v, jour);
  return destination != null && distanceKm(position, destination) > DISTANCE_SUR_PLACE_KM;
}

/** Les looks que l'écran Valise montre : toutes leurs pièces dans la valise, des chaussures et un sac (ValiseScreen, `looks`). */
export function looksVisibles(v: ValiseGardee, pool: readonly Item[]): LookValise[] {
  const pieces = v.pieceIds.map((id) => pool.find((i) => i.id === id)).filter((i): i is Item => !!i);
  const ids = pieces.map((p) => p.id);
  return v.looks.filter((l) => l.ids.every((id) => ids.includes(id)) && lookAChaussuresEtSac(l.ids, pieces, lookChezSoi(l, v.situations)));
}

export interface ValiseDuJourConsulte {
  valise: ValiseGardee;
  /** 1 pour le jour du départ. */
  numero: number;
  /** Le look de la journée, en tenue planifiée virtuelle ; null quand le planning n'en donne pas pour ce jour. */
  journee: TenuePlanifiee | null;
  /** Le look du soir, en tenue planifiée virtuelle ; null sans look du soir ce jour-là. */
  soir: TenuePlanifiee | null;
  /**
   * Tous les looks de la valise (ceux que son écran montre), avec leur occasion — la première de ses situations — et TOUTES celles
   * qu'il sert : « Autre tenue » les parcourt pendant le séjour, dans l'occasion de la tenue affichée (lookSuivantConforme).
   */
  looks: { ids: number[]; occasion: TenuePlanifiee["occasion"]; occasions: TenuePlanifiee["occasion"][]; libelle: string | null }[];
  /** L'activité du programme servie par le look de la journée, et par celui du soir (carrousel du séjour, 06/11/2026). */
  libelleJournee: string | null;
  libelleSoir: string | null;
}

export function looksValiseDuJour(v: ValiseGardee, jour: string, pool: readonly Item[]): ValiseDuJourConsulte {
  const jours = joursDuSejour(v.depart, v.retour);
  const numero = jours.indexOf(jour) + 1;
  const looks = looksVisibles(v, pool);
  // Une valise composée avant le planning jour par jour n'en a pas : aucun look attribué, la tenue du jour se tire dans ses pièces.
  const planning = planningDeLaValise(v, jours, looks, pool);
  // Les pièces réservées à la valise (maillot, surchemise de plage… piecesDeValise.ts, 06/11/2026) : « ces pièces ne doivent pas être
  // proposées dans les tenues recommandées, planifiées, du jour » — SAUF le jour où le programme prévoit leur activité (arbitré le même
  // jour : « Look de plage ou de rando ou de spa… ») : ce jour-là, le look de plage est la tenue du jour. Jamais dans « Autre tenue ».
  const reservees = new Set(pool.filter(estPieceDeValise).map((i) => i.id));
  const deBaignade = (ids: readonly number[]) => ids.some((id) => reservees.has(id));
  const duJour = planning.filter(
    (c) => c.jour === jour && c.look != null && (!deBaignade(looks[c.look].ids) || estActiviteDeVacances(c.sousId))
  );
  const virtuel = (moment: TenuePlanifiee["moment"], c: (typeof duJour)[number] | undefined): TenuePlanifiee | null => {
    if (!c || c.look == null) return null;
    const look = looks[c.look];
    const occasion = elementProgramme(c.sousId)?.mere ?? v.situations[look.situations[0]]?.occasion ?? "quotidien";
    return {
      id: `${PREFIXE_PLAN_VALISE}${v.id}:${jour}:${moment === "Soirée" ? "soir" : "jour"}`,
      jour,
      moment,
      occasion,
      sousChoix: null,
      // La ville de CE jour pour un road trip (etapesSejour.ts, 30/10/2026) : sa météo et son libellé sont ceux de l'étape.
      lieu: destinationDuJour(v, jour),
      typeLieu: null,
      dressingSeul: false,
      pieceIds: [...look.ids],
      temp: null,
      weatherLabel: null,
    };
  };
  const celluleJournee = duJour.find((c) => c.creneau === "jour") ?? duJour.find((c) => c.creneau === "trajet");
  const celluleSoir = duJour.find((c) => c.creneau === "soir");
  return {
    valise: v,
    numero,
    looks: looks.filter((l) => !deBaignade(l.ids)).map((l) => {
      const occasions = [...new Set(l.situations.map((i) => v.situations[i]?.occasion).filter((o): o is TenuePlanifiee["occasion"] => !!o))];
      const sousId = l.situations.map((i) => v.situations[i]?.sousIds?.[0]).find((x): x is string => !!x);
      // L'occasion suit l'activité qui donne son libellé (30/11/2026, signalé : « Plage » dit « pour une journée au bureau ») : la phrase
      // de la carte se lit sur l'occasion ; une activité nommée par une situation et une occasion prise à une autre se contredisaient.
      const element = sousId ? elementProgramme(sousId) : null;
      return { ids: [...l.ids], occasion: element?.mere ?? occasions[0] ?? "quotidien", occasions: occasions.length ? occasions : ["quotidien"], libelle: element?.libelle ?? null };
    }),
    journee: virtuel("Toute la journée", celluleJournee),
    soir: virtuel("Soirée", celluleSoir),
    libelleJournee: celluleJournee?.libelle ?? null,
    libelleSoir: celluleSoir?.libelle ?? null,
  };
}

/**
 * LA MÉTÉO DU JOUR PASSE AVANT LE LOOK PRÉVU (30/11/2026, signalé : jupe, débardeur et sandales par 4° ; arbitré : A). Un look de la
 * valise que la météo du jour contredit (meteoDuLook.ts, les règles dures du moteur relues à l'identique) n'est plus la tenue du jour,
 * ni le look du soir, ni une proposition du carrousel : la tenue du jour se tire alors dans les pièces de la valise, par le moteur, qui
 * applique la météo. Le soir est jugé sur la température du soir quand elle est connue. La valise elle-même ne change pas.
 */
export function selonLaMeteo(c: ValiseDuJourConsulte, pool: readonly Item[], meteo: MeteoDuLook & { tempSoir?: number }): ValiseDuJourConsulte {
  const pieces = (ids: readonly number[]) => ids.map((id) => pool.find((i) => i.id === id)).filter((i): i is Item => !!i);
  const contredit = (ids: readonly number[], m: MeteoDuLook) => lookContreLaMeteo(pieces(ids), m);
  const soirMeteo = { temp: meteo.tempSoir ?? meteo.temp, label: meteo.label };
  const journee = c.journee && contredit(c.journee.pieceIds, meteo) ? null : c.journee;
  const soir = c.soir && contredit(c.soir.pieceIds, soirMeteo) ? null : c.soir;
  return {
    ...c,
    journee,
    soir,
    libelleJournee: journee ? c.libelleJournee : null,
    libelleSoir: soir ? c.libelleSoir : null,
    looks: c.looks.filter((l) => !contredit(l.ids, meteo)),
  };
}

/** Les pièces de la valise, résolues : le vivier de « Autre tenue » pendant le séjour — jamais une pièce restée à la maison. */
export const piecesDeLaValise = (v: ValiseGardee, pool: readonly Item[]): Item[] =>
  v.pieceIds.map((id) => pool.find((i) => i.id === id)).filter((i): i is Item => !!i);

/** Le vivier de la tenue du jour pendant le séjour : les pièces de la valise, sans les pièces réservées à la baignade (06/11/2026). */
export const piecesDeLaValisePourLeJour = (v: ValiseGardee, pool: readonly Item[]): Item[] =>
  piecesDeLaValise(v, pool).filter((i) => !estPieceDeValise(i));

/**
 * UNE VALISE QUI PEUT HABILLER (30/10/2026, signalé : « On prépare ta première tenue — ton dressing et ta capsule ne couvrent pas encore
 * cette occasion » alors que le dressing est rempli). Pendant un séjour, la tenue du jour ne pioche que dans la valise : une valise sans
 * haut avec bas, ni robe ou combinaison (des pièces retirées, des pièces disparues du dressing) laissait le moteur sans tenue possible,
 * et l'accueil accusait le dressing. Même test que le moteur (hasStructuralOption, logic.ts). Sans cela, la tenue du jour revient au
 * dressing et à la capsule, comme hors séjour.
 */
export function valisePeutHabiller(pieces: readonly Pick<Item, "cat">[]): boolean {
  const haut = pieces.some((p) => p.cat === "haut");
  const bas = pieces.some((p) => ["pantalon", "jean", "jupe", "short"].includes(p.cat));
  return (haut && bas) || pieces.some((p) => p.cat === "robe" || p.cat === "combinaison");
}

/**
 * « AUTRE TENUE » PENDANT LE SÉJOUR (20/10/2026) : le look suivant de la valise, dans l'ordre de la valise, en revenant au début —
 * jamais la tenue affichée. Les looks de la valise sont complets et composés pour ce voyage ; tirer de nouvelles tenues dans ses seules
 * pièces pouvait rendre une tenue sans chaussures quand la météo du jour écartait celles de la valise. null : aucun autre look.
 */
export function lookSuivant<T extends { ids: number[] }>(looks: readonly T[], courante: readonly number[]): T | null {
  const cle = (ids: readonly number[]) => [...new Set(ids)].sort((a, b) => a - b).join(",");
  const actuelle = cle(courante);
  const i = looks.findIndex((l) => cle(l.ids) === actuelle);
  for (let k = 1; k <= looks.length; k++) {
    const l = looks[(Math.max(i, -1) + k + looks.length) % looks.length];
    if (cle(l.ids) !== actuelle) return l;
  }
  return null;
}

/**
 * « AUTRE TENUE » GARDE L'OCCASION (22/10/2026, demandé : « que la conformité de tenue depuis laquelle on demande une autre tenue
 * soit gardée »). Avant : le look suivant de la valise, quelle que soit son occasion — d'un look de mariage, on passait à un look de
 * plage. Désormais seuls les looks qui servent l'occasion de la tenue affichée sont parcourus, et l'occasion reste celle-là. null : la
 * valise n'a pas d'autre look pour cette occasion — le store tire alors une tenue de cette occasion dans les seules pièces de la valise.
 */
export function lookSuivantConforme<T extends { ids: number[]; occasions: readonly string[] }>(looks: readonly T[], courante: readonly number[], occasion: string): T | null {
  return lookSuivant(
    looks.filter((l) => l.occasions.includes(occasion)),
    courante
  );
}

/**
 * « TON SÉJOUR EN COURS » (17/11/2026, brief « Widget Séjour en cours », SejourEnCours.tsx) : ce que la carte de l'accueil dit du séjour
 * du jour, tiré des mêmes données que l'écran Valise — la valise du jour (valiseDuJour), le rang du jour dans ses jours (joursDuSejour) et
 * ses looks (looksVisibles, ce que l'onglet Looks montre). null hors séjour : avant le départ (la carte « Prochain départ » s'en charge)
 * et après le retour.
 */
export interface SejourEnCours {
  valise: ValiseGardee;
  /** 1 le jour du départ. */
  jour: number;
  /** Le nombre de jours du séjour, départ et retour compris. */
  total: number;
  /** Les tenues préparées : les looks que l'écran de la valise montre. */
  tenues: number;
}

export function sejourEnCours(valises: readonly ValiseGardee[], jour: string, pool: readonly Item[]): SejourEnCours | null {
  const v = valiseDuJour(valises, jour);
  if (!v) return null;
  const jours = joursDuSejour(v.depart, v.retour);
  const rang = jours.indexOf(jour);
  if (rang < 0) return null;
  return { valise: v, jour: rang + 1, total: jours.length, tenues: looksVisibles(v, pool).length };
}
