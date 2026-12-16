import { estDansLUnivers, filtrerParUnivers } from "./univers";
import { CATALOG, type CatalogItem } from "./catalog";
import { chaussureHabillee, estChaussettes, fermetureMaille, formalityOf, intensiteOf, isStatement, suggestOccasions, tonsOf } from "./attributes";
import { isSunny, necessiteLeSoleil, type Weather } from "./data";
import { effetMorphologique } from "./garmentEffect";
import { accordCoupe } from "./coupesPieces";
import type { PreferencesSilhouette } from "./preferencesSilhouette";
import {
  STYLE_ID_TO_CATALOG_LABEL,
  paletteHexes,
  type Affinite,
  type Intensite,
  type Profile,
  type StyleId,
} from "./profile";
import type { CapsuleSeason, CategoryKey, Item, IntensiteCouleur, OccasionKey, Season, Tons } from "./types";
import { estPieceDeValise } from "./piecesDeValise";
import { colorimetrieUtilisable } from "./colorimetrie";
import { compatibiliteRonde, estSilhouetteRonde, type Corpulence } from "./silhouetteRonde";

/** Bascule saisonnière pilotée par la température de la ville. */
export function weatherSeasonBucket(temp: number): Season {
  return temp >= 20 ? "Printemps / Été" : "Automne / Hiver";
}

/** Bucket météo (2 valeurs) correspondant à une saison calendaire de capsule (4 valeurs). */
export function capsuleSeasonBucket(s: CapsuleSeason): Season {
  return s === "Printemps" || s === "Été" ? "Printemps / Été" : "Automne / Hiver";
}

/*
 * LE CALENDRIER D'ABORD, SAUF VRAIE CHALEUR (arbitrage du 30/09/2026, option 2,
 * après la capture « 21° le 30 septembre, et un haut sans manches avec des
 * sandales au bureau »).
 *
 * Depuis le 15/09, la température l'emporte sur le calendrier dès 20° : une
 * soirée douce d'automne compte déjà comme de l'été. `chaleurHorsSaison`
 * relève ce seuil quand le calendrier est en automne-hiver : la moitié
 * printemps-été de la température n'y est admise qu'à partir de lui. Le côté
 * froid n'est pas touché (un manteau à 15° en avril reste possible) : la
 * décision ne porte que sur la chaleur.
 *
 * Paramètre facultatif : omis, la règle d'origine s'applique à l'identique —
 * c'est ce qui permet de mesurer l'avant et l'après dans la même exécution
 * (AGENTS.md). [EN MESURE — pas encore branché en production.]
 */

/** La moitié d'année que la température impose, une fois le calendrier consulté. */
export function moitieThermique(temp: number, calendaire?: CapsuleSeason, chaleurHorsSaison?: number): Season {
  const moitie = weatherSeasonBucket(temp);
  if (chaleurHorsSaison == null || !calendaire) return moitie;
  const duCalendrier = capsuleSeasonBucket(calendaire);
  return duCalendrier === "Automne / Hiver" && moitie === "Printemps / Été" && temp < chaleurHorsSaison ? duCalendrier : moitie;
}

export type { CapsuleSeason };
export const CAPSULE_SEASONS: CapsuleSeason[] = ["Printemps", "Été", "Automne", "Hiver"];

/** Saison calendaire courante — pilote la capsule "de départ" affichée par défaut (indépendante de la météo du jour). */
/**
 * Saison calendaire d'une date donnée. Extraite de `currentSeasonKey` le
 * 23/09/2026 pour « Planifier une tenue » : une tenue préparée pour le 1er
 * septembre depuis le 29 août relève de l'automne, pas de l'été. Le découpage
 * est inchangé, au mois près.
 */
export function saisonCalendairePour(d: Date): CapsuleSeason {
  const m = d.getMonth();
  return m <= 1 || m === 11 ? "Hiver" : m <= 4 ? "Printemps" : m <= 7 ? "Été" : "Automne";
}

export function currentSeasonKey(): CapsuleSeason {
  return saisonCalendairePour(new Date());
}

/**
 * Température représentative par saison — repli neutre quand une valeur
 * concrète est nécessaire sans dépendre de la météo du jour.
 *
 * ARBITRÉ LE 21/09/2026, après `reglage-temperatures`. Ces quatre nombres
 * servent à DEUX choses, et c'est ce qui a rendu l'arbitrage long :
 *   · le filtre de composition des capsules (ci-dessous, `capsuleTemp`) ;
 *   · le découpage de l'axe des températures par `saisonCapsulePourMeteo`, qui
 *     choisit le vivier de la tenue du jour — usage né du correctif du 15/09,
 *     postérieur à la première mesure du réglage.
 *
 * Mesuré sur les deux usages dans la même exécution, 8 styles × 10 occasions ×
 * 15 tirages, et 45 températures de −10 à 34° pour le second. Contre le réglage
 * précédent (16/24/14/6) : exclusions démontrées 15 → 4, pièces mortes 4 → 0,
 * pièces portées sous leur minimum 154 → 6 sur 54 000 tenues, et AUCUNE
 * dégradation à aucune des 45 températures.
 *
 * DEUX CONTRAINTES STRUCTURELLES, démontrées, à respecter si ces valeurs
 * rebougent un jour :
 *   · Printemps et Automne ne doivent jamais partager une valeur.
 *     `saisonCapsulePourMeteo` garde la première saison STRICTEMENT plus proche
 *     dans l'ordre Printemps, Été, Automne, Hiver : à égalité, l'Automne
 *     devient inatteignable et n'est plus jamais servi comme vivier du jour.
 *   · Hiver ne peut pas descendre à 5 tant qu'Automne vaut 12. La frontière
 *     tomberait à 8,5°, une journée à 9° recevrait un vivier d'automne, et la
 *     mesure rend alors 50 pièces portées sous leur minimum à cette seule
 *     température. Éviter cela demande |Automne − 9| > |Hiver − 9|.
 *
 * Le gain des gelées qu'on croyait devoir à Hiver 5 n'en venait pas : il tenait
 * à la borne `min 3` de la réf 498 (collants opaques 60–80 DEN), corrigée en
 * base le 21/09. Une fois cette borne juste, Hiver 7 ne coûte plus rien.
 */
const REPRESENTATIVE_TEMP: Record<CapsuleSeason, number> = {
  Printemps: 14,
  Été: 24,
  Automne: 12,
  Hiver: 7,
};

/** La température représentative d'une saison de capsule (lecture seule, 05/11/2026 : « Une sélection pensée pour toi » la cite). */
export const temperatureDeSaison = (saison: CapsuleSeason): number => REPRESENTATIVE_TEMP[saison];

/**
 * Météo synthétique représentative d'une saison de capsule (recette
 * 19/08/2026, module "Comment porter cette pièce ?") — pour un contexte
 * "toutes les façons de la porter" qui doit rester valable sur toute la
 * saison, pas seulement la météo du jour (cf. weather réel, réservé à la
 * Tenue du jour).
 *
 * `tempOverride` est la couture d'audit jumelle de
 * `SelectionStrategy.tempRepresentative` : elle sert à construire la météo
 * assortie à une température candidate. La production ne la renseigne jamais.
 */
export function representativeWeatherFor(season: CapsuleSeason, tempOverride?: number): Weather {
  const temp = tempOverride ?? REPRESENTATIVE_TEMP[season];
  return {
    season: weatherSeasonBucket(temp),
    temp,
    label: season === "Été" ? "Ensoleillé" : "Nuageux",
    seasons: [weatherSeasonBucket(temp), "Toutes saisons"],
    // Même référentiel que `seasons`, la température seule, sans calendrier.
    saisons: [saisonThermique(temp)],
  };
}

/**
 * La saison de capsule dont la température représentative est la plus proche
 * de la météo du jour.
 *
 * ARBITRÉ LE 15/09/2026, après la capture « 28° et l'application me propose un
 * blazer de laine sous un trench ». La capsule suivait la saison CALENDAIRE :
 * en septembre elle était bâtie pour l'Automne, à 14°, et à 28° plus rien n'y
 * passait le filtre de température — l'échelle de `poolFor` descendait alors
 * au barreau qui abandonne la météo, et ressortait le trench.
 *
 * Cette fonction n'invente aucune constante : elle se sert des quatre
 * températures représentatives, déjà mesurées. Mesuré le 14/09 sur dix
 * journées où le calendrier et le thermomètre se contredisent : 167 pièces
 * portées au-dessus de leur borne haute passent à 0, sans perdre une seule
 * occasion.
 *
 * Elle décide du vivier de la TENUE DU JOUR seulement. L'écran Capsule reste
 * calendaire — c'est un vestiaire de saison, et c'est ce que le mot veut dire
 * (arbitrage de l'utilisatrice, même jour).
 *
 * `tempRepresentative` est la couture d'audit jumelle de celle de
 * `representativeWeatherFor` et de `SelectionStrategy` : les quatre valeurs
 * découpent implicitement l'axe des températures à mi-chemin entre elles,
 * donc changer le réglage déplace ces frontières. Sans ce paramètre, un audit
 * du réglage devrait recopier ce `reduce` et mesurerait sa propre lecture du
 * code plutôt que le code. La production ne le renseigne jamais.
 */
export function saisonCapsulePourMeteo(
  temp: number,
  tempRepresentative?: Partial<Record<CapsuleSeason, number>>,
  /** Levier en mesure (30/09/2026) : en automne-hiver calendaire, le vivier reste dans cette moitié d'année sous `chaleurHorsSaison`. Omis : règle d'origine. */
  calendrier?: { calendaire: CapsuleSeason; chaleurHorsSaison: number }
): CapsuleSeason {
  const reference = (s: CapsuleSeason) => tempRepresentative?.[s] ?? REPRESENTATIVE_TEMP[s];
  const garde =
    calendrier && capsuleSeasonBucket(calendrier.calendaire) === "Automne / Hiver" && temp < calendrier.chaleurHorsSaison;
  const candidates = garde ? CAPSULE_SEASONS.filter((s) => capsuleSeasonBucket(s) === "Automne / Hiver") : CAPSULE_SEASONS;
  return candidates.reduce((meilleure, s) =>
    Math.abs(reference(s) - temp) < Math.abs(reference(meilleure) - temp) ? s : meilleure
  );
}

/**
 * Seuil de « vraie chaleur » (arbitré le 30/09/2026, option 2 : le calendrier
 * d'abord, sauf vraie chaleur). En automne-hiver calendaire, la moitié
 * printemps-été n'est admise — pièces (`weatherForDay`) et vivier
 * (`saisonCapsulePourMeteo`) — qu'à partir de cette température.
 *
 * Mesuré par `chaleur-hors-saison.audit.ts` (catalogue réel, 623 pièces, 8
 * styles × 10 occasions × 8 tirages, dressing vide puis dressing synthétique
 * du cas signalé), les deux leviers ensemble contre la règle d'origine, dans
 * la même exécution. Automne entre 20° et 23° : pièces hors calendrier 73-76 %
 * → 0 %, sandales 6 % → 0 %, « hors max » 0 → 0, « nue < min » 0 → 0,
 * cellules 80 → 80 (72 → 72 sur le dressing synthétique). Rien ne se dégrade
 * aux autres températures ni aux autres saisons. Étiquette : DÉMONTRÉ pour
 * ces scénarios, pas au-delà.
 */
export const CHALEUR_HORS_SAISON = 24;

/** La saison du vivier de la tenue du jour : la météo, bornée par le calendrier sous la vraie chaleur. */
export function saisonCapsuleDuJour(temp: number, calendaire: CapsuleSeason = currentSeasonKey()): CapsuleSeason {
  return saisonCapsulePourMeteo(temp, undefined, { calendaire, chaleurHorsSaison: CHALEUR_HORS_SAISON });
}

/**
 * La météo du jour telle que l'application la compose (extrait de store.tsx le
 * 14/09/2026 — implémentation UNIQUE, celle que le moteur exécute et celle que
 * les audits mesurent).
 *
 * `seasons` inclut le bucket de la saison CALENDAIRE en plus de celui déduit de
 * la température : sans lui, une journée dont la température contredit la
 * saison (ex. 15° et nuageux en plein août) vidait le pool vêtement de
 * certaines occasions malgré une capsule bien fournie (signalé 23/08/2026). Ce
 * bucket grossier n'est qu'un premier tri — la protection météo réelle reste
 * meteoMinTemp/meteoMaxTemp, appliquée par applyTempFilter (logic.ts).
 */
export function weatherForDay(temp: number, label: string, saisonCalendaire: CapsuleSeason, chaleurHorsSaison?: number): Weather {
  const season = weatherSeasonBucket(temp);
  // `season` décrit la température et ne bouge pas ; seule l'admission des
  // pièces (`seasons`, `saisons`) consulte le calendrier (levier du 30/09).
  const admise = moitieThermique(temp, saisonCalendaire, chaleurHorsSaison);
  const calendarBucket = capsuleSeasonBucket(saisonCalendaire);
  const seasons: Season[] =
    calendarBucket === admise ? [admise, "Toutes saisons"] : [admise, calendarBucket, "Toutes saisons"];
  return { season, temp, label, seasons, saisons: saisonsDuJour(temp, saisonCalendaire, chaleurHorsSaison) };
}

/**
 * LES QUATRE SAISONS DANS LE MOTEUR (27/09/2026, demandé : « Je veux bien
 * qu'il en tienne compte »).
 *
 * Une pièce du dressing peut porter ses quatre saisons (Item.saisons). Le
 * moteur les lit désormais, mais en AFFINANT la règle en place, jamais en la
 * remplaçant : `seasons` admet deux moitiés d'année — celle de la
 * température (seuil 20°, weatherSeasonBucket) et celle du calendrier. Les
 * saisons du jour gardent ces deux sources et choisissent, dans chacune, UNE
 * saison :
 *
 *   · le calendrier donne sa saison telle quelle ;
 *   · la température donne, dans sa moitié d'année, la saison dont la
 *     température représentative est la plus proche — aucune constante
 *     nouvelle : ≥ 20° → Été ; de 10° à 19° → Automne ; sous 10° → Hiver.
 *
 * CONSÉQUENCE DÉMONTRÉE (test ajoutPiece.test.ts, toutes les températures de
 * −5° à 35° × les quatre saisons calendaires) : une pièce cochée sur une
 * moitié d'année entière — Printemps + Été, Automne + Hiver — ou sur les
 * quatre est admise exactement les mêmes jours qu'avant. Seules changent les
 * pièces cochées autrement (une saison seule, Printemps + Automne…), qui
 * étaient jusque-là ramenées à leur moitié d'année ou à « Toutes saisons ».
 *
 * L'asymétrie est héritée, et assumée : sous 20°, la règle d'origine admet
 * les pièces d'automne-hiver même au printemps (un manteau à 15° en avril).
 * La saison thermique d'une journée douce est donc l'Automne, jamais le
 * Printemps — sans quoi le manteau coché Automne + Hiver disparaîtrait des
 * journées fraîches d'avril, ce qu'il ne faisait pas.
 */
export function saisonThermique(temp: number, moitie: Season = weatherSeasonBucket(temp)): CapsuleSeason {
  const candidates = CAPSULE_SEASONS.filter((s) => capsuleSeasonBucket(s) === moitie);
  return candidates.reduce((meilleure, s) =>
    Math.abs(REPRESENTATIVE_TEMP[s] - temp) < Math.abs(REPRESENTATIVE_TEMP[meilleure] - temp) ? s : meilleure
  );
}

/** Les saisons du jour : celle du calendrier et la saison thermique, dans l'ordre de l'année. */
export function saisonsDuJour(temp: number, saisonCalendaire: CapsuleSeason, chaleurHorsSaison?: number): CapsuleSeason[] {
  const retenues = new Set<CapsuleSeason>([saisonCalendaire, saisonThermique(temp, moitieThermique(temp, saisonCalendaire, chaleurHorsSaison))]);
  return CAPSULE_SEASONS.filter((s) => retenues.has(s));
}

/** Ce contre quoi une pièce est jugée de saison : les moitiés d'année admises, et les saisons du jour quand elles sont connues. */
export interface ContexteSaisonnier {
  seasons: Season[];
  saisons?: CapsuleSeason[];
}

/** Le contexte d'une capsule de saison connue : sa moitié d'année, et elle seule en quatre saisons. */
export function contexteCapsule(s: CapsuleSeason): ContexteSaisonnier {
  return { seasons: [capsuleSeasonBucket(s), "Toutes saisons"], saisons: [s] };
}

/**
 * Une pièce est-elle de saison ? Ses quatre saisons croisées avec celles du
 * jour quand les deux sont connues ; sinon la règle d'origine, à
 * l'identique (`seasons.includes(season)`) — pièces du catalogue, pièces
 * enregistrées avant les quatre saisons.
 */
export function estDeSaison(item: Pick<Item, "season" | "saisons">, contexte: ContexteSaisonnier): boolean {
  const duJour = contexte.saisons;
  if (item.saisons?.length && duJour?.length) return item.saisons.some((s) => duJour.includes(s));
  // « Toutes saisons » explicite : toutes les météos du moteur l'ont déjà
  // dans `seasons` (weatherForDay, representativeWeatherFor), l'écrire ici
  // ne change donc rien pour elles et protège un contexte qui l'oublierait.
  return item.season === "Toutes saisons" || contexte.seasons.includes(item.season);
}

const STYLE_FIT: Record<string, RegExp> = {
  Minimaliste: /t-shirt|jean droit|chemise en lin|pull col rond|pantalon large|baskets blanches|mocassins|sac cabas|ceinture/,
  "Casual chic": /jean|chemise en lin|mocassins|cabas|pull col rond|ballerines/,
  "Classique chic": /chemis|tailleur|escarpin|gilet|pull torsad|robe chemise|ballerines|trench|manteau laine/,
  Romantique: /blouse|soie|rose poudré|jupe|robe|dentelle|foulard|ballerines/,
  "Bohème": /lin|foulard|jupe|robe portefeuille|robe longue|sandales|chapeau|écharpe|kaki|moutarde|rouille/,
  Streetwear: /sweat|baskets|jean brut|jogging|coupe-vent|débardeur|molleton/,
  Preppy: /chemise|pull col rond|gilet|mocassins|ceinture|rayé|marine|chino/,
  Glamour: /soie|escarpins|robe|doré|paillet/,
  // Pièces du dressing seulement (le catalogue porte ses étiquettes) — les traits des capsules Créatif de référence (30/10/2026,
  // docs/capsules/creatif/) : motif, couleur ou ligne affirmés.
  "Créatif": /graphique|illustr|imprimé|arty|artistique|abstrait|color-block|colorblock|patchwork|empiècement|asymétri|sculptur|jacquard|bicolore|contrast/,
};

/** Familles du bloc Sport pour l'option « par_style » (SelectionStrategy.sportParStyle). */
const FAMILLES_SPORT: CategoryKey[][] = [["haut", "pull"], ["pantalon", "jean", "jupe", "short"], ["chaussures"]];

/**
 * Le bloc Sport « par style » : dans chaque famille, les pièces du style du profil (et les essentiels fonctionnels, gourde et sac de
 * sport) ; à défaut, tout le sport de la famille. Jamais appelé en production (levier d'audit, cf. SelectionStrategy.sportParStyle).
 */
function sportDuStyle(sportPool: CatalogItem[], styles: string[], essentiel: (it: Item) => boolean): CatalogItem[] {
  const duStyle = (it: CatalogItem) => essentiel(it) || styles.some((st) => styleFit(it, st));
  const familleDe = (it: CatalogItem) => FAMILLES_SPORT.findIndex((f) => f.includes(it.cat));
  const out: CatalogItem[] = [];
  for (let f = -1; f < FAMILLES_SPORT.length; f++) {
    const famille = sportPool.filter((it) => familleDe(it) === f);
    const retenues = famille.filter(duStyle);
    out.push(...(retenues.length ? retenues : famille));
  }
  return out;
}

export function styleFit(it: Item, style: string): boolean {
  if (it.styleTags) return it.styleTags.includes(style);
  const rx = STYLE_FIT[style];
  return rx ? rx.test((it.name + " " + it.color).toLowerCase()) : false;
}

export function bestStyleFor(it: Item): string {
  return Object.keys(STYLE_FIT).find((st) => styleFit(it, st)) || "Casual chic";
}

/**
 * Coupes à privilégier par morphologie — sert à ordonner la sélection
 * (les pièces les plus flatteuses d'abord), jamais à exclure.
 */
const MORPHO_FIT: Record<string, RegExp> = {
  f_sablier: /portefeuille|cache-cœur|robe|jupe|ceinture|blazer/,
  f_triangle_inverse: /jupe|pantalon large|jean|chino|robe longue|évasé/,
  f_poire: /blouse|chemis|blazer|top|collier|boucles|foulard|épaul/,
  f_rectangle: /pull|gilet|combinaison|trench|blazer|torsad/,
  f_pomme: /fluide|longue|portefeuille|lin|large|oversize/,
};

export function morphoFit(it: Item, morpho: string | null): boolean {
  if (!morpho) return false;
  if (it.morphologyTags) return it.morphologyTags.includes(morpho);
  const rx = MORPHO_FIT[morpho];
  return rx ? rx.test((it.name + " " + it.color).toLowerCase()) : false;
}

/** Points de vigilance par morphologie (scoring négatif R-S9) — jamais bloquant. */
const MORPHO_AVOID: Record<string, RegExp> = {
  f_sablier: /oversize|large|ample/,
  f_triangle_inverse: /épaul|structuré haut|blazer|manches bouffantes/,
  f_poire: /moulant|ceinture serrée/,
  f_rectangle: /^(?!.*(pull|gilet|combinaison|trench|blazer|torsad)).*coupe droite.*$/,
  f_pomme: /moulant|ceinture serrée|col montant/,
};

export function morphoVigilance(it: Item, morpho: string | null): boolean {
  if (!morpho) return false;
  const rx = MORPHO_AVOID[morpho];
  return rx ? rx.test((it.name + " " + it.color).toLowerCase()) : false;
}

const INTENSITE_TAG: Record<Intensite, IntensiteCouleur> = {
  "Douces et discrètes": "douce",
  "Profondes et intenses": "intense",
  "Lumineuses": "lumineuse",
  "Un mélange": "melange",
};

/** La pièce contredit l'affinité de palette du profil — jamais si l'une des deux vaut "les deux"/pas de préférence. */
function tonsConflict(itemTons: Tons, affinite: Affinite | null): boolean {
  if (!affinite || affinite === "Les deux" || affinite === "Je ne sais pas") return false;
  if (itemTons === "les_deux") return false;
  const want: Tons = affinite === "Tons chauds" ? "chauds" : "froids";
  return itemTons !== want;
}

/** La pièce contredit l'intensité de palette du profil — jamais si l'une des deux vaut "un mélange"/pas de préférence. */
function intensiteConflict(itemIntensite: IntensiteCouleur, intensite: Intensite | null): boolean {
  if (!intensite || intensite === "Un mélange") return false;
  if (itemIntensite === "melange") return false;
  return itemIntensite !== INTENSITE_TAG[intensite];
}

/**
 * Compatibilité avec la palette personnelle du profil (recette 12/08/2026) :
 * une pièce correspond si sa teinte est l'une des couleurs choisies (base/
 * neutres/accents) OU si son ton et son intensité ne contredisent pas
 * l'affinité/intensité déclarées — jamais exclusif, une pièce sans conflit
 * connu passe toujours (esprit "préférence molle", comme R-S10).
 */
export function paletteFit(it: Item, profile: Profile): boolean {
  if (paletteHexes(profile).includes(it.hex)) return true;
  return !tonsConflict(tonsOf(it), profile.paletteAffinite) && !intensiteConflict(intensiteOf(it), profile.paletteIntensite);
}

/**
 * Plafond produit : une capsule ne dépasse jamais 40 pièces, Sport COMPRIS
 * (règle énoncée le 28/08/2026 — « le maximum à ne pas dépasser pour chaque
 * capsule par style et par saison »). Avant ce budget, la cible de 40
 * n'existait nulle part dans le code : les quotas sommaient à 35 hors Sport
 * et cinq mécanismes ajoutaient par-dessus sans borne. Mesuré alors :
 * 24 capsules sur 24 au-dessus du plafond, 44,5 pièces en moyenne.
 */
export const CAPSULE_MAX_PIECES = 40;

/**
 * Macro-catégories de la sélection qualitative de capsule (recette
 * 24/08/2026, plafonds + tri qualitatif — remplace le tri basique/morpho +
 * slice(50) qui laissait passer 49 pièces sur une capsule Minimaliste,
 * certaines catégories à 12 pièces quand Vestes plafonnait à 1 seule).
 * Regroupe les 14 CategoryKey en 7 blocs.
 *
 * Les quotas somment à 30, et non plus à 35 : le budget de la capsule est
 * de 40 pièces, dont il faut défalquer le bloc Sport (5 à 6 pièces mesurées)
 * et les garanties hors quota (formalité, ensure, chaussures d'intérieur,
 * collants — 4 à 5 pièces mesurées). Les 5 places retirées sont prises sur
 * les familles les mieux dotées ou les moins structurantes ; vestes-manteaux
 * (paliers de formalité) et accessoires (déjà tendus, les collants s'y
 * perdaient) restent inchangés.
 */
const CAPSULE_GROUPS: { name: string; cats: CategoryKey[]; quota: number }[] = [
  { name: "hauts", cats: ["haut", "pull"], quota: 7 },
  { name: "bas", cats: ["pantalon", "jean", "jupe", "short"], quota: 6 },
  { name: "robes-combinaisons", cats: ["robe", "combinaison"], quota: 3 },
  { name: "vestes-manteaux", cats: ["veste", "manteau"], quota: 5 },
  { name: "chaussures", cats: ["chaussures"], quota: 3 },
  { name: "accessoires", cats: ["sac", "accessoire"], quota: 4 },
  { name: "bijoux", cats: ["bijou"], quota: 2 },
];

/** Catégories structurantes (étape 3, garde-fou formalité) — celles dont dépend le palier de formalité d'une tenue complète. */
const STRUCTURING_GROUPS = new Set(["hauts", "bas", "robes-combinaisons"]);

/** Occasions couvertes par une pièce — déclarées si présentes, sinon repli sur la déduction existante (jamais une pièce sans donnée qui compte pour zéro par accident). Exporté pour `composeWardrobePool`, qui doit trancher la même question avec la même règle. */
export function occasionsOf(it: Item): OccasionKey[] {
  return it.occasion && it.occasion.length ? it.occasion : suggestOccasions(it.cat, it.shoeType);
}

/**
 * Couture d'audit (phase 10, 29/08/2026). Permet d'exécuter la sélection
 * RÉELLE — mêmes filtres, même boucle gloutonne, même `covered` partagé —
 * avec un rang morphologique différent, sans dupliquer le pipeline dans un
 * script d'audit où il divergerait aussitôt.
 *
 * `STRATEGIE_PRODUCTION` est la valeur par défaut de tous les appels : le
 * comportement de production est strictement inchangé tant qu'aucun appelant
 * ne passe autre chose. Aucun code applicatif ne renseigne ce paramètre.
 */
export type SelectionStrategy = {
  /**
   * LA SILHOUETTE RONDE (15/11/2026, silhouetteRonde.ts) : "rang" ajoute un rang de compatibilité (familles de pièces favorisées pour
   * la combinaison morphologie + silhouette ronde), juste après la direction morphologique et la coupe préférée — la règle
   * morphologique propre reste prioritaire. Jamais un filtre, jamais négatif. Absent : rien ne change.
   */
  silhouetteRonde?: "rang";
  /** Interne : la silhouette déclarée du profil, posée par computeDefaultCapsule pour le rang silhouetteRonde. */
  corpulence?: Corpulence | null;
  /**
   * LEVIER D'AUDIT — LA SAISON COLORIMÉTRIQUE DANS LA CAPSULE (15/11/2026, question de la propriétaire : « pourquoi la capsule ne
   * s'adapte pas à ma colorimétrie ? »). La capsule ne lit que les couleurs préférées ; la saison (couleurs signature et neutres) ne
   * sert qu'aux tenues. Ce levier la fait entrer comme RANG de la sélection, jamais comme filtre : une pièce de la palette passe
   * devant à égalité de ce qui précède, aucune pièce n'est écartée, les couleurs « à doser » ne comptent pas.
   *   "apres_occasions" : juste après la couverture des occasions — le plus fort, avant « basique » ;
   *   "apres_basique" : juste après « basique » (et la coupe préférée), avant la direction morphologique ;
   *   "departage"     : en dernier, avant l'id — ne départage que des pièces par ailleurs équivalentes ;
   *   "hierarchie"    : à la place de "apres_occasions", un rang à trois niveaux — couleur préférée (2), puis couleur de la saison (1),
   *                     puis le reste (0). ARBITRAGE ÉDITORIAL de la propriétaire, 15/11/2026 : « il faut plus tenir compte des couleurs
   *                     préférées, puis la colorimétrie vient juste après ».
   * Le filet de sécurité (ensure) prend alors aussi la palette pour ses couleurs. EN PRODUCTION DEPUIS LE 15/11/2026 : "hierarchie".
   * `hexSaison` est calculé par computeDefaultCapsule depuis le profil ; un appelant ne le renseigne pas.
   */
  colorimetrieCapsule?: "apres_occasions" | "apres_basique" | "departage" | "hierarchie";
  hexSaison?: ReadonlySet<string>;
  hexPreferees?: ReadonlySet<string>;
  /** Rang 3 : `morphoFit` legacy, ou neutre (le rang disparaît du tri). */
  rang3: "legacy" | "neutre";
  /** Rang 4 : direction de compensation V2, absente par défaut. "A" et "B" sont deux fonctions de saturation. */
  v2: false | "A" | "B";
  /**
   * Mailles fermées en capsule Été. "exclues" est la production depuis le
   * 31/08/2026 ; "admises" reproduit le comportement d'avant, pour qu'un audit
   * mesure l'avant et l'après DANS LA MÊME EXÉCUTION sans dupliquer le
   * pipeline (AGENTS.md, « Conséquence pratique pour les scripts d'audit »).
   *
   * Facultatif, et le défaut est le comportement de PRODUCTION : seul
   * "admises" désactive la règle. Les audits antérieurs construisent leurs
   * propres littéraux de stratégie pour mesurer la morphologie ; les rendre
   * tous responsables d'une règle qui ne les concerne pas serait le meilleur
   * moyen de la désactiver par inadvertance dans l'un d'eux.
   */
  maillesFermeesEte?: "exclues" | "admises";
  /**
   * Manteaux d'automne-hiver dans une capsule Été. "exclus" est la production
   * depuis le 01/10/2026 (signalé : « le manteau cape structuré apparaît dans
   * une capsule été ») ; "admis" reproduit le comportement d'avant, pour qu'un
   * audit mesure l'avant et l'après dans la même exécution. Même convention
   * que `maillesFermeesEte` : seul "admis" désactive la règle.
   */
  manteauHorsSaisonEte?: "exclu" | "admis";
  /**
   * Température représentative de chaque saison de capsule, pour les seules
   * saisons qu'on veut déplacer. Absent — le cas de la production, qui ne
   * renseigne jamais ce paramètre — `REPRESENTATIVE_TEMP` s'applique
   * inchangé.
   *
   * Cette couture existe parce que ces quatre nombres décident de
   * l'APPARTENANCE (capsule.ts:517) : une pièce dont la plage ne couvre pas
   * la température de la saison est absente d'une capsule qu'elle déclare,
   * sans erreur ni log. Les mesurer suppose de comparer plusieurs valeurs
   * DANS LA MÊME EXÉCUTION et sur le même pool (AGENTS.md, point 3) ; les
   * coder en dur obligerait à dupliquer le pipeline, donc à mesurer une
   * copie plutôt que le moteur.
   */
  tempRepresentative?: Partial<Record<CapsuleSeason, number>>;
  /**
   * Bloc Sport de la capsule. PRODUCTION depuis le 31/10/2026 (option C2, validée par la propriétaire, mesurée :
   * scripts/creatif-sport.audit.ts, docs/capsules/creatif/plan-integration-creatif.md § 9) : « etiquette » — une pièce de sport du
   * catalogue n'entre dans une capsule que si elle porte le style du profil ; une pièce sans étiquette de style (catalogue de démo), la
   * gourde et le sac de sport entrent toujours. Le sport COMMUN porte donc tous les styles : une future pièce de sport commune doit
   * les porter tous, sinon elle n'apparaît que dans ses styles.
   * "commun" reproduit la règle d'avant (arbitrage du 24/08/2026 : tout le sport du pool, quel que soit le style) ; "par_style"
   * (option C, écartée : elle modifiait les autres styles et cassait le Sport Créatif homme au printemps) garde, famille par famille, le
   * sport du style, avec repli sur le sport commun. Même convention que les autres leviers : absent = production.
   */
  sportParStyle?: "commun" | "par_style" | "etiquette";
  /**
   * COUPES PRÉFÉRÉES DU PROFIL (31/10/2026, lot 4 du brief « Évolution de l'onboarding »). PRODUCTION : "apres_basique" (validé
   * le 31/10/2026 après mesure, scripts/preferences-silhouette.audit.ts). Absent : le rang n'existe pas (comportement d'avant). Une pièce dont une coupe
   * connue est préférée (coupesPieces.ts) gagne un rang dans la clé de sélection, placé selon la valeur :
   *   "avant_basique"   : juste après la couverture d'occasions (la plus forte) ;
   *   "apres_basique"   : après « basique de capsule », avant la morphologie (la préférence explicite passe avant le conseil) ;
   *   "apres_direction" : simple départage, après la morphologie.
   * Jamais avant la couverture d'occasions (contrainte réelle) ; le style a déjà filtré le pool. Une coupe inconnue, ou aucune
   * préférence, vaut 0 pour tous : le rang ne départage rien.
   */
  coupesPreferees?: "avant_basique" | "apres_basique" | "apres_direction";
  /**
   * MISE EN VALEUR PRIME SUR LA DIRECTION MORPHOLOGIQUE (31/10/2026, lot 4). PRODUCTION : true (validé le 31/10/2026). Quand la
   * personne veut mettre en valeur la zone que la direction de sa silhouette minimise (poire + « Mes hanches » ; triangle inversé
   * + « Mes épaules »), cet axe de `valeurDirection` est neutralisé. L'autre axe reste.
   */
  miseEnValeurPrime?: boolean;
  /**
   * UNE PAIRE HABILLÉE DANS CHAQUE CAPSULE FEMME (01/11/2026, validé par la propriétaire après mesure : 34 capsules femme sur 36 n'en
   * avaient aucune, et R-S25 laisse alors toute tenue de soirée sans chaussures). Hors quota, comme les chaussures d'intérieur et les
   * collants. Absent : comportement d'avant.
   */
  paireHabillee?: "garantie";
  /**
   * LES PIÈCES JUMELLES (05/11/2026, signalé : « dans cette capsule j'ai deux tee-shirts blancs », puis « il faut éviter les
   * doublons »). « evitees » : une pièce jumelle d'une pièce déjà retenue (cf. `sontJumelles`) n'entre que s'il ne reste aucune
   * autre candidate. Absent : comportement d'avant, pour l'audit avant / après. Mesuré sur l'export du catalogue du 31/10/2026
   * (jumelles-capsule.audit.ts, 64 capsules) : 45 jumelles dans 38 capsules avant, 9 dans 9 après ; 62 capsules gardent leur taille,
   * 2 (homme Minimaliste, Automne et Hiver) perdent le second t-shirt blanc sans remplaçant — sa place est allée à une pièce que
   * les garanties de fin ajoutaient déjà.
   */
  jumelles?: "evitees";
  /**
   * LE FILET DE SÉCURITÉ RESPECTE LA SAISON ET LE STYLE (15/11/2026, signalé : un compte neuf — homme, Classique chic, Casual chic,
   * Minimaliste, intensité « Profondes et intenses », six couleurs choisies — n'avait aucune tenue du jour). Quand la sélection ne retient
   * aucune pièce d'une catégorie essentielle, `ensure` en repioche une dans tout le catalogue. Il respectait la température, mais ni la
   * saison ni le style, et prenait d'abord une pièce aux couleurs choisies : il ramenait une chemise de printemps, en lin, de style
   * Créatif, dans une capsule d'automne — que le moteur écarte ensuite (hors saison). Plus aucun haut habillé, plus aucune tenue.
   * "respectee" : le filet cherche d'abord dans la saison de la capsule ET les styles du profil, puis dans la saison seule, puis partout
   * (comme avant) ; les couleurs choisies départagent à l'intérieur de ce rang. Absent : le filet d'avant (audit avant / après).
   * Mesuré (premiere-tenue.audit.ts, même exécution) : le cas signalé passe de 100 % à 0 % d'échecs ; 30 cellules homme sans tenue → 0 ;
   * aucune cellule ne perd sa tenue ; 4 à 66 % des capsules changent selon la palette. Validé par la propriétaire le 15/11/2026.
   */
  filetSaison?: "respectee";
  /**
   * UNE CRAVATE DANS LA CAPSULE À CHEMISE (09/12/2026, signalé par la propriétaire : « il manque des cravates pour les tenues habillées
   * de l'homme »). « garantie » : quand la capsule retient une chemise et qu'une cravate du catalogue relève d'un style du profil, la
   * meilleure entre hors quota, comme les collants et la paire habillée — elle ne prend la place d'aucune pièce. Jamais d'un autre style :
   * une capsule dont les styles n'ont pas de cravate reste identique. Absent : comportement d'avant (audit cravates-homme).
   */
  cravate?: "garantie";
  /**
   * LES CHAUSSETTES DU STYLE (11/12/2026, demandé : « il faut que ça apporte quelque chose au style »). « du_style » : les chaussettes du
   * catalogue qui relèvent strictement d'un style du profil et de la saison entrent dans la capsule, hors quota ; le moteur ne les pose que
   * dans ses associations (logic.ts). Absent : comportement d'avant (audit chaussettes).
   */
  chaussettes?: "du_style";
};
/**
 * Depuis le 29/08/2026, la production ne consulte plus `morphoFit` au rang 3.
 * Mesuré sur 120 capsules et 5 répétitions indépendantes : ce signal retirait
 * 16,5 points de compensation à une poire et lui ajoutait 29,1 points de
 * direction défavorable, coûtait 7,4 % de diversité à une pomme pour laquelle
 * le modèle refuse explicitement toute règle, et contredisait le statut de
 * garde-fou pur du sablier. Les 623 pièces du catalogue passent par
 * l'expression régulière de repli : aucune n'a la colonne `morphologies`
 * renseignée, donc ce signal n'a jamais reposé sur une donnée déclarée.
 *
 * La stratégie reste paramétrable pour que la comparaison reste possible en
 * audit, mais aucun code applicatif ne renseigne ce paramètre.
 */
export const STRATEGIE_PRODUCTION: SelectionStrategy = {
  rang3: "neutre",
  v2: "A",
  maillesFermeesEte: "exclues",
  // Lot 4 (31/10/2026), validé par la propriétaire après mesure (docs/onboarding-evolution/audit-lot4-moteur.md) : la coupe
  // préférée départage après « basique », avant la direction morphologique ; la mise en valeur neutralise l'axe qui la contredit.
  // Sans préférence, rien ne change (garde-fou mesuré : 0 capsule différente).
  coupesPreferees: "apres_basique",
  miseEnValeurPrime: true,
  paireHabillee: "garantie",
  jumelles: "evitees",
  filetSaison: "respectee",
  // LA CRAVATE (09/12/2026), cf. SelectionStrategy.cravate — mesurée dans scripts/cravates-homme.audit.ts.
  cravate: "garantie",
  chaussettes: "du_style",
  // LES COULEURS DE LA CAPSULE (15/11/2026), validé par la propriétaire après mesure (scripts/colorimetrie-capsule.audit.ts, run 46) :
  // couleur préférée d'abord, couleur de la saison colorimétrique ensuite, juste après la couverture des occasions. Femme, Noir /
  // Marine / Camel : couleurs préférées 31,4 → 39,7 %, saison 22,2 → 27,7 %, basiques 21,8 → 20,3, occasions impossibles 0 → 0.
  colorimetrieCapsule: "hierarchie",
  // LA SILHOUETTE RONDE (15/11/2026), validée par la propriétaire après mesure (silhouette-ronde-moteur.audit.ts, runs 47 et 48) :
  // ronde seule, vêtements compatibles 36,7 → 42,5 %, taille, style et basiques inchangés, 0 occasion perdue. docs/silhouette-ronde.md.
  silhouetteRonde: "rang",
};

/** La production juste avant la règle de la silhouette ronde (15/11/2026) — pour l'audit silhouette-ronde-moteur. */
export const STRATEGIE_AVANT_SILHOUETTE_RONDE: SelectionStrategy = { ...STRATEGIE_PRODUCTION, silhouetteRonde: undefined };

/** La production juste avant les couleurs hiérarchisées de la capsule (15/11/2026) — pour l'audit colorimetrie-capsule. */
export const STRATEGIE_AVANT_COULEURS_HIERARCHISEES: SelectionStrategy = { ...STRATEGIE_PRODUCTION, colorimetrieCapsule: undefined };

/** La production juste avant le filet de sécurité qui respecte saison et style (15/11/2026) — pour l'audit premiere-tenue. */
export const STRATEGIE_AVANT_FILET_SAISON: SelectionStrategy = { ...STRATEGIE_PRODUCTION, filetSaison: undefined };

/** La production juste avant la règle des pièces jumelles (05/11/2026) — pour l'audit avant / après (jumelles-capsule.audit.ts). */
export const STRATEGIE_AVANT_JUMELLES: SelectionStrategy = { ...STRATEGIE_PRODUCTION, jumelles: undefined };

/** La production juste avant la paire habillée garantie (01/11/2026) — pour l'audit avant / après. */
export const STRATEGIE_AVANT_PAIRE_HABILLEE: SelectionStrategy = {
  rang3: "neutre",
  v2: "A",
  maillesFermeesEte: "exclues",
  coupesPreferees: "apres_basique",
  miseEnValeurPrime: true,
};

/** La production juste avant le lot 4 (31/10/2026) — pour que l'audit mesure l'avant et l'après dans la même exécution. */
export const STRATEGIE_AVANT_LOT4: SelectionStrategy = { rang3: "neutre", v2: "A", maillesFermeesEte: "exclues" };

/** Comportement d'avant le 29/08/2026 — conservé pour les audits comparatifs. */
export const STRATEGIE_LEGACY: SelectionStrategy = { rang3: "legacy", v2: false, maillesFermeesEte: "admises", sportParStyle: "commun" };

/** Familles pertinentes pour chaque extrémité de la silhouette. */
const CATS_HAUT: CategoryKey[] = ["haut", "pull", "veste", "manteau"];
const CATS_BAS: CategoryKey[] = ["pantalon", "jean", "jupe", "short"];

/**
 * Saturation molle : la valeur du n-ième levier déjà représenté décroît, sans
 * jamais s'annuler. Un seuil qui couperait à n serait un quota déguisé.
 */
const SATURATION: Record<"A" | "B", (n: number) => number> = {
  A: (n) => [1, 0.6, 0.3, 0.05][n] ?? 0.02,
  B: (n) => 1 / (1 + n),
};

/**
 * CE QUE CE SIGNAL PRÉTEND, ET CE QU'IL NE PRÉTEND PAS.
 *
 * Capsela ne prétend pas déterminer si un vêtement est « flatteur » pour une
 * morphologie. Le moteur utilise la morphologie uniquement comme signal
 * SECONDAIRE de répartition des volumes, après les critères fonctionnels de
 * couverture d'occasion et de caractère basique — un rang 1 qui diffère ne
 * peut jamais être renversé par lui, ce qu'un test verrouille.
 *
 * Le signal est asymétrique et contextuel : il privilégie certains volumes
 * complémentaires selon la morphologie déclarée, sans jamais imposer une
 * préférence absolue pour les épaules ou pour les hanches. Le volume d'épaules
 * qui va dans le sens d'une poire va contre celui d'un triangle inversé, et
 * réciproquement.
 *
 * Direction de compensation apportée par une pièce, RAPPORTÉE à la
 * morphologie déclarée. Ce n'est pas une qualité intrinsèque de la pièce : le
 * volume d'épaules qui va dans le sens d'une poire va contre celui d'un
 * triangle inversé. Un critère de diversité morphologique agnostique
 * dégraderait donc la moitié des profils, ce que la phase 8 a mesuré.
 *
 * Rectangle, sablier et pomme renvoient 0 : le modèle V2 n'a pas de règle de
 * sélection défendable pour eux, et lui en inventer une contredirait le
 * principe « UNKNOWN plutôt que donnée fausse ».
 */
/** L'axe de direction que la mise en valeur déclarée neutralise, ou null (cf. SelectionStrategy.miseEnValeurPrime). */
export function axeNeutraliseParMiseEnValeur(morphology: string | null, miseEnValeur: readonly string[] | null | undefined): "haut" | "bas" | null {
  if (!miseEnValeur?.length) return null;
  if (morphology === "f_poire" && miseEnValeur.includes("hanches")) return "bas";
  if (morphology === "f_triangle_inverse" && miseEnValeur.includes("epaules")) return "haut";
  return null;
}

function valeurDirection(it: Item, morphology: string | null, retenues: CatalogItem[], saturation: "A" | "B", neutralise: "haut" | "bas" | null = null): number {
  if (!morphology) return 0;
  const e = effetMorphologique(it);
  if (e.confiance === "inconnue") return 0;
  const poids = SATURATION[saturation];
  const dejaLa = (axe: "haut" | "bas") =>
    retenues.filter((r) => axeDirection(r, morphology) === axe).length;
  const axe = axeDirection(it, morphology);
  if (!axe || axe === neutralise) return 0;
  const intensite = morphology === "f_poire"
    ? (CATS_HAUT.includes(it.cat) ? e.epaules : 3 - e.hanches)
    : (CATS_BAS.includes(it.cat) ? e.hanches : 3 - e.epaules);
  return poids(dejaLa(axe)) * intensite;
}

/**
 * Les morphologies pour lesquelles la sélection change RÉELLEMENT.
 *
 * `valeurDirection` est le seul endroit où la morphologie pèse encore sur la
 * capsule en production (`rang3: "neutre"` depuis le 29/08/2026 n'y consulte
 * plus `morphoFit`). Or elle ne rend un axe que pour ces deux-là : rectangle,
 * sablier et pomme retournent 0, faute de règle de sélection défendable — et
 * leur en inventer une contredirait « UNKNOWN plutôt que donnée fausse ».
 *
 * Exportée le 15/09/2026 pour que l'écran Capsule puisse dire à qui sa
 * sélection doit quelque chose à sa morphologie, sans l'annoncer à celles dont
 * elle ne change rien. `axeDirection` passe par cette même liste : l'affichage
 * et le moteur ne peuvent donc pas diverger.
 */
export const MORPHOLOGIES_AVEC_DIRECTION: readonly string[] = ["f_poire", "f_triangle_inverse"];

/** True si la morphologie oriente effectivement la sélection. Cf. MORPHOLOGIES_AVEC_DIRECTION. */
export function morphologieOrienteLaSelection(morphology: string | null | undefined): boolean {
  return morphology != null && MORPHOLOGIES_AVEC_DIRECTION.includes(morphology);
}

/**
 * La silhouette oriente-t-elle la capsule, toutes règles confondues (15/11/2026) ? La direction morphologique (A, V), ou la règle de la
 * silhouette ronde quand elle est en production. C'est CETTE fonction que les textes consultent pour dire « ta silhouette » ;
 * `morphologieOrienteLaSelection` reste la seule direction (valeurDirection), que d'autres règles lisent.
 */
export function silhouetteOrienteLaCapsule(morphology: string | null | undefined, corpulence?: Corpulence | null): boolean {
  return morphologieOrienteLaSelection(morphology) || (STRATEGIE_PRODUCTION.silhouetteRonde === "rang" && estSilhouetteRonde(morphology, corpulence));
}

/**
 * True si la sélection a compté cette pièce au titre de la morphologie
 * déclarée (rang 4 de `pickBestMarginal`). Exportée le 25/09/2026 pour la
 * fiche d'une suggestion de l'écran Capsule, qui ne doit dire « pensée aussi
 * pour ta silhouette » que d'une pièce dont c'est vrai. Lecture seule de
 * `axeDirection`, que le moteur utilise : l'affichage ne peut pas diverger.
 * La saturation ne s'annulant jamais (cf. SATURATION), un axe non nul vaut
 * toujours une valeur strictement positive.
 */
export function pieceOrienteeParMorphologie(it: Item, morphology: string | null | undefined, miseEnValeur?: readonly string[] | null): boolean {
  // L'axe neutralisé par la mise en valeur (production depuis le 31/10/2026) ne compte plus : la fiche ne l'annonce pas.
  const axe = axeDirection(it, morphology ?? null);
  return axe !== null && axe !== axeNeutraliseParMiseEnValeur(morphology ?? null, miseEnValeur);
}

/** Extrémité sur laquelle la pièce apporte une direction utile à cette morphologie, ou null. */
function axeDirection(it: Item, morphology: string | null): "haut" | "bas" | null {
  if (!morphologieOrienteLaSelection(morphology)) return null;
  const e = effetMorphologique(it);
  if (e.confiance === "inconnue") return null;
  if (morphology === "f_poire") {
    if (CATS_HAUT.includes(it.cat) && e.epaules >= 2) return "haut";
    if (CATS_BAS.includes(it.cat) && e.hanches <= 1) return "bas";
    return null;
  }
  if (morphology === "f_triangle_inverse") {
    if (CATS_BAS.includes(it.cat) && e.hanches >= 2) return "bas";
    if (CATS_HAUT.includes(it.cat) && e.epaules <= 1) return "haut";
    return null;
  }
  return null;
}

/**
 * Pièce qui débloque le plus d'occasions pas encore couvertes par la
 * capsule en cours de construction — marginale, pas brute (une pièce qui
 * ne fait que redécouvrir une occasion déjà acquise n'apporte rien).
 * Égalité tranchée par est_basique_capsule, puis compatibilité
 * morphologique (cf. morphoFit, préservé de l'ancien tri), puis id
 * (déterministe).
 */
function pickBestMarginal(
  candidates: CatalogItem[],
  covered: Set<OccasionKey>,
  morphology: string | null,
  strategy: SelectionStrategy = STRATEGIE_PRODUCTION,
  retenues: CatalogItem[] = [],
  prefs: PreferencesSilhouette | null = null
): CatalogItem | null {
  const neutralise = strategy.miseEnValeurPrime ? axeNeutraliseParMiseEnValeur(morphology, prefs?.miseEnValeur) : null;
  const coupe = (it: CatalogItem, place: SelectionStrategy["coupesPreferees"]) =>
    strategy.coupesPreferees === place ? accordCoupe(it, prefs?.coupes) : 0;
  // Les deux rangs morphologiques sont TOUJOURS présents dans la clé. Sous la
  // stratégie de production, le rang 4 vaut 0 pour tout candidat : une valeur
  // constante ne peut jamais départager, donc la clé se comporte exactement
  // comme l'ancienne [occasions, basique, morphoFit, -id].
  // Les rangs « coupe » valent 0 pour tous sans le levier (production) : constants, ils ne départagent rien.
  const palette = (it: CatalogItem, place: SelectionStrategy["colorimetrieCapsule"]) => {
    if (place === "apres_occasions" && strategy.colorimetrieCapsule === "hierarchie")
      return strategy.hexPreferees?.has(it.hex) ? 2 : strategy.hexSaison?.has(it.hex) ? 1 : 0;
    return strategy.colorimetrieCapsule === place && strategy.hexSaison?.has(it.hex) ? 1 : 0;
  };
  const scoreKey = (it: CatalogItem): number[] => [
    occasionsOf(it).filter((o) => !covered.has(o)).length,
    palette(it, "apres_occasions"),
    coupe(it, "avant_basique"),
    it.estBasiqueCapsule ? 1 : 0,
    coupe(it, "apres_basique"),
    palette(it, "apres_basique"),
    strategy.rang3 === "legacy" && morphoFit(it, morphology) ? 1 : 0,
    strategy.v2 ? valeurDirection(it, morphology, retenues, strategy.v2, neutralise) : 0,
    coupe(it, "apres_direction"),
    strategy.silhouetteRonde === "rang" ? compatibiliteRonde(it, morphology, strategy.corpulence) : 0,
    palette(it, "departage"),
    -it.id,
  ];
  // Comparaison lexicographique : le premier critère qui diffère tranche
  // (couverture marginale > basique > morphologie > id, dans cet ordre).
  const isBetter = (a: number[], b: number[]) => {
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return a[i] > b[i];
    }
    return false;
  };
  let best: CatalogItem | null = null;
  let bestKey: number[] | null = null;
  for (const it of candidates) {
    const key = scoreKey(it);
    if (!best || !bestKey || isBetter(key, bestKey)) {
      best = it;
      bestKey = key;
    }
  }
  return best;
}

/**
 * Sélection qualitative d'un bloc macro-catégorie (étapes 2.1/2.2) : 1
 * place réservée à la meilleure pièce statement=true du pool si au moins
 * une existe (sautée sinon — styles sobres type Minimaliste), puis le
 * reste du quota rempli par couverture d'occasion marginale décroissante
 * contre l'ensemble de la capsule en construction (pas juste cette
 * catégorie, cf. paramètre `covered` partagé entre tous les appels).
 */
/**
 * Signature d'apparence d'une pièce du catalogue — l'URL du visuel affiché.
 * Deux pièces rattachées au même asset la partagent à l'identique : c'est
 * exactement ce que l'œil voit comme « la même pièce ».
 *
 * `null` quand aucun visuel n'est prêt : ces pièces s'affichent avec un
 * placeholder et ne doivent jamais être dédupliquées entre elles, sans quoi
 * une capsule entière se réduirait à une pièce par groupe tant que le
 * catalogue n'a pas ses images.
 */
function signatureVisuelle(it: CatalogItem): string | null {
  return it.imageStatus === "ready" && it.imageUrl ? it.imageUrl : null;
}

const sansAccent = (v: string | null | undefined): string =>
  (v ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase();

/**
 * LES PIÈCES JUMELLES (05/11/2026). Deux pièces sont jumelles si elles ont la même catégorie, la même couleur, et des sous-types du
 * catalogue dont l'un prolonge l'autre : « T-shirt » et « T-shirt col rond » (le cas signalé, ids 448 et 451), mais pas « Pull col
 * roulé » et « Pull col rond », ni « Robe portefeuille » et « Robe chemise ». Le motif et la longueur des manches, quand ils sont
 * connus des deux côtés, doivent aussi être les mêmes ; inconnus d'un côté, ils ne séparent pas. Le niveau de formalité aussi : des
 * baskets de sport et des baskets de ville blanches, un t-shirt technique et un t-shirt de coton noirs ne servent pas les mêmes
 * occasions (mesuré sur l'export du 31/10 : sans cette condition, presque toutes les jumelles restantes étaient de ce type). Sans
 * sous-type ou sans couleur : jamais jumelle, faute de savoir.
 */
export function sontJumelles(a: Item, b: Item): boolean {
  const ta = sansAccent(a.subtype).split(/\s+/).filter(Boolean);
  const tb = sansAccent(b.subtype).split(/\s+/).filter(Boolean);
  if (!ta.length || !tb.length || a.cat !== b.cat) return false;
  const couleur = sansAccent(a.color);
  if (!couleur || couleur !== sansAccent(b.color)) return false;
  const [court, long] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
  if (court.some((mot, i) => long[i] !== mot)) return false;
  const compatibles = (x?: string, y?: string) => !x || !y || sansAccent(x) === sansAccent(y);
  return compatibles(a.motif, b.motif) && compatibles(a.manches, b.manches) && formalityOf(a) === formalityOf(b);
}

/**
 * Les candidates qui ont le MOINS de jumelles parmi les pièces déjà retenues : d'abord celles qui n'en ont aucune ; s'il n'y en a
 * plus, celles qui n'en ont qu'une (jamais une troisième pièce identique avant une deuxième ailleurs), etc. Jamais vide quand
 * `candidates` ne l'est pas : la capsule ne rétrécit pas à cause de la règle.
 */
function horsJumelles(candidates: CatalogItem[], retenues: readonly CatalogItem[], strategy: SelectionStrategy): CatalogItem[] {
  if (strategy.jumelles !== "evitees" || candidates.length < 2) return candidates;
  const n = (it: CatalogItem) => retenues.reduce((k, r) => k + (sontJumelles(it, r) ? 1 : 0), 0);
  const comptes = candidates.map(n);
  const min = Math.min(...comptes);
  return candidates.filter((_, i) => comptes[i] === min);
}

/**
 * Une capsule ne montre jamais deux fois la même image (signalé le
 * 28/08/2026 : « beaucoup de doublons de pièces dans les capsules »).
 *
 * La déduplication ne portait que sur `id`, alors que le catalogue mutualise
 * volontairement les visuels par clé visuelle — quatre robes écrues
 * différentes partagent une seule photo. Deux d'entre elles sélectionnées
 * ensemble donnaient donc bien deux pièces distinctes en base, mais deux
 * fois la même vignette à l'écran.
 *
 * Correctif d'affichage assumé : il masque la répétition sans corriger la
 * granularité des clés, qui demanderait de régénérer des centaines de
 * visuels. La pièce évincée n'est pas perdue, une autre prend sa place.
 */
function selectGroup(
  pool: CatalogItem[],
  quota: number,
  covered: Set<OccasionKey>,
  morphology: string | null,
  visuelsUtilises: Set<string>,
  strategy: SelectionStrategy = STRATEGIE_PRODUCTION,
  /** Pièces déjà retenues dans les groupes précédents — le rang 4 lit la redondance sur la capsule entière, pas sur le seul groupe. */
  dejaRetenues: CatalogItem[] = [],
  prefs: PreferencesSilhouette | null = null
): CatalogItem[] {
  const picked: CatalogItem[] = [];
  let remaining = quota;

  const retenir = (it: CatalogItem) => {
    picked.push(it);
    occasionsOf(it).forEach((o) => covered.add(o));
    const sig = signatureVisuelle(it);
    if (sig) visuelsUtilises.add(sig);
    remaining -= 1;
  };
  const disponible = (it: CatalogItem) => {
    const sig = signatureVisuelle(it);
    return !sig || !visuelsUtilises.has(sig);
  };

  const statementCandidates = pool.filter((it) => isStatement(it) && disponible(it));
  if (statementCandidates.length && remaining > 0) {
    const best = pickBestMarginal(horsJumelles(statementCandidates, [...dejaRetenues, ...picked], strategy), covered, morphology, strategy, [...dejaRetenues, ...picked], prefs);
    if (best) retenir(best);
  }

  let candidates = pool.filter((it) => !picked.some((p) => p.id === it.id) && disponible(it));
  while (remaining > 0 && candidates.length) {
    const best = pickBestMarginal(horsJumelles(candidates, [...dejaRetenues, ...picked], strategy), covered, morphology, strategy, [...dejaRetenues, ...picked], prefs);
    if (!best) break;
    retenir(best);
    candidates = candidates.filter((it) => it.id !== best.id && disponible(it));
  }

  return picked;
}

/**
 * Capsule par défaut : sélection du catalogue personnalisée par le profil
 * (genre, météo de la ville, style, couleurs préférées) puis ordonnée par
 * compatibilité morphologique. Chaque filtre ne s'applique que s'il laisse
 * assez de pièces pour rester une capsule complète.
 */
export function computeDefaultCapsule(
  profile: Profile,
  weather: Weather,
  excludedIds: number[] = [],
  seasonKey?: CapsuleSeason,
  sourcePool: CatalogItem[] = CATALOG,
  /** Couture d'audit — cf. SelectionStrategy. La production ne renseigne jamais ce paramètre. */
  strategy: SelectionStrategy = STRATEGIE_PRODUCTION
): CatalogItem[] {
  // Les pièces réservées à la valise (maillots, surchemises de plage, 06/11/2026, piecesDeValise.ts) n'entrent dans aucune capsule :
  // écartées ici, à la source, elles ne reviennent pas non plus par les filets de sécurité qui repiochent dans `sourcePool`.
  sourcePool = sourcePool.filter((it) => !estPieceDeValise(it));
  if (strategy.silhouetteRonde) strategy = { ...strategy, corpulence: profile.corpulence ?? null };
  // Levier d'audit colorimetrieCapsule (cf. SelectionStrategy) : la palette de la saison, signature et neutres.
  if (strategy.colorimetrieCapsule) {
    strategy = {
      ...strategy,
      hexSaison: colorimetrieUtilisable(profile.colorimetrie) ? new Set([...(profile.colorimetrie.signature ?? []), ...(profile.colorimetrie.neutres ?? [])]) : new Set(),
      hexPreferees: new Set(paletteHexes(profile)),
    };
  }
  const excluded = new Set(excludedIds);
  let base = sourcePool.filter((it) => !excluded.has(it.id));

  // R-B15 — symétrique du filtre appliqué à la génération de la tenue du jour
  // (logic.ts) : une pièce qui ne se justifie que par temps ensoleillé (ex.
  // lunettes de soleil) n'est jamais suggérée dans la capsule hors météo
  // ensoleillée.
  if (!isSunny(weather)) {
    base = base.filter((it) => !necessiteLeSoleil(it));
  }

  // L'UNIVERS DU PROFIL FILTRE AVANT TOUT (12/11/2026, univers.ts — reprend le filtrage symétrique du 18/08/2026 et le correctif des
  // filets de sécurité du 21/08/2026). Plus de garde-fou « au moins 16 pièces » qui annulait le filtre, plus de catalogue entier pour un
  // profil sans genre : les filets ensure() plus bas repiochent dans `sourcePool` avec la même règle.
  base = filtrerParUnivers(base, profile.gender);
  const dansLUnivers = (it: CatalogItem) => estDansLUnivers(it, profile.gender);

  const bucket = seasonKey ? capsuleSeasonBucket(seasonKey) : weatherSeasonBucket(weather.temp);

  // Arbitrage éditorial du 31/08/2026 : « pas de pull en été, juste des gilets
  // ou vestes ». Une maille fermée (cf. fermetureMaille) n'entre pas dans une
  // capsule Été ; les mailles ouvertes — cardigans, gilets — y restent
  // éligibles, et les vestes ne sont pas concernées.
  //
  // Exclusion DURE, posée AVANT les filtres relâchables ci-dessous et jamais
  // soumise à leur seuil de 16 pièces : une règle éditoriale qui s'annulerait
  // dès que le pool est pauvre ne serait pas une règle. Mesuré sur le
  // vestiaire réel : 3 pièces retirées sur les 10 pulls éligibles à l'Été, 7
  // conservées — aucun risque de vider la catégorie.
  //
  // Conditionnée à `seasonKey === "Été"` et non au bucket "Printemps / Été" :
  // l'arbitrage porte sur l'été, pas sur le printemps, et le bucket confond
  // les deux. Sans `seasonKey`, rien n'atteste qu'on est en été — la règle ne
  // s'applique donc pas plutôt que de s'appliquer au jugé. Tous les appelants
  // de production passent une saison.
  if (seasonKey === "Été" && strategy.maillesFermeesEte !== "admises") {
    base = base.filter((it) => fermetureMaille(it) !== "fermée");
  }

  const seasonFit = base.filter((it) => it.season === bucket || it.season === "Toutes saisons");
  if (seasonFit.length >= 16) base = seasonFit;

  // Plage de température (correctif 20/08/2026) — jamais appliquée ici
  // jusque-là, contrairement à generateOutfit/swapOutfitPiece (logic.ts) :
  // un article dont le season_capsule touche à la fois Printemps et Automne
  // (mais ni Été ni Hiver, ex. des collants mi-saison) retombe sur le bucket
  // "Toutes saisons" faute d'un modèle de saison plus fin (cf. Season,
  // 3 valeurs seulement) — il n'était donc jamais exclu de la capsule Été
  // malgré des bornes meteo_min_temp/meteo_max_temp explicites qui
  // l'excluent clairement. Utilise la température représentative de la
  // saison demandée plutôt que la météo du jour, cohérent avec l'esprit
  // "valable sur toute la saison" de la capsule (cf. representativeWeatherFor).
  const capsuleTemp = seasonKey ? (strategy.tempRepresentative?.[seasonKey] ?? REPRESENTATIVE_TEMP[seasonKey]) : weather.temp;
  const tempFit = base.filter(
    (it) => (it.meteoMinTemp == null || capsuleTemp >= it.meteoMinTemp) && (it.meteoMaxTemp == null || capsuleTemp <= it.meteoMaxTemp)
  );
  if (tempFit.length >= 16) base = tempFit;

  // profile.styles porte des ids (StyleId) depuis la Tâche 7 — traduits en
  // libellé catalogue avant de matcher styleFit()/it.styleTags, qui restent
  // eux au format libellé français (colonne `styles` de vestiaire_universel).
  const styles = (profile.styles || [])
    .map((id) => STYLE_ID_TO_CATALOG_LABEL[id as StyleId])
    .filter((label): label is string => Boolean(label));
  // La gourde et le sac de sport sont purement fonctionnels (recette
  // 22/08/2026, signalé : "la gourde doit s'afficher pour tous les styles
  // dans la catégorie sport") — aucun style esthétique n'a de sens à leur
  // appliquer, donc ils échappent au filtre de curation par style plutôt que
  // de risquer d'être exclus faute de correspondre à la garde-robe stylée du
  // profil (ex. Bohème, Classique chic...).
  const isSportEssential = (it: Item) =>
    (it.cat === "accessoire" && it.accessoireType === "Gourde") || (it.cat === "sac" && it.sacType === "Sac de sport");
  let curated = styles.length ? base.filter((it) => isSportEssential(it) || styles.some((st) => styleFit(it, st))) : base;
  if (curated.length < 18) curated = base;

  const favColors = paletteHexes(profile);
  const hasPaletteProfile = favColors.length > 0 || !!profile.paletteAffinite || !!profile.paletteIntensite;
  if (hasPaletteProfile) {
    const pFit = curated.filter((it) => paletteFit(it, profile));
    if (pFit.length >= 12) curated = pFit;
  }

  // Bloc Sport isolé avant le calcul du plafond (étape 0, recette
  // 24/08/2026, plafonds + tri qualitatif) : formalité 0 traité à part —
  // jamais soumis au même tri qualitatif que le reste (cf. bloc Sport
  // ci-dessous), pour ne jamais faire concurrence aux pièces non-Sport sur
  // la couverture d'occasion (les deux restent des populations distinctes
  // même si le total est partagé). Pris sur `base` (saison/météo/genre
  // déjà appliqués), jamais sur `curated` (style + palette) — correctif
  // 24/08/2026, signalé : plus aucune tenue Sport disponible dès que le
  // catalogue Sport ne matchait pas le style du profil (ex. Minimaliste),
  // le bloc Sport disparaissait entièrement avant même d'être isolé. Même
  // logique que isSportEssential ci-dessus (gourde/sac de sport) : le
  // Sport est fonctionnel, jamais un choix esthétique à filtrer par style.
  const isSportPiece = (it: Item) => formalityOf(it) === 0;
  const sportPool = base.filter(isSportPiece);
  const nonSportPool = curated.filter((it) => !isSportPiece(it));

  // Sélection qualitative par macro-catégorie (étapes 1-2) : remplace
  // l'ancien tri basique/morpho + slice(50) qui laissait passer des
  // capsules à 49 pièces (12 hauts, 6 chaussures) quand Vestes plafonnait à
  // 1 seule — la requête catalogue (style × saison × genre) n'avait aucun
  // plafond par catégorie. Bloc à quota de 30 pièces hors Sport, réparti par
  // quota indicatif (cf. CAPSULE_GROUPS), rempli par couverture d'occasion
  // marginale décroissante plutôt qu'un plafond arbitraire.
  const covered = new Set<OccasionKey>();
  // Partagé par tous les groupes : une même image ne peut apparaître qu'une
  // fois dans la capsule, quelle que soit la famille de vêtement.
  const visuelsUtilises = new Set<string>();
  const poolByGroup = new Map<string, CatalogItem[]>();
  let out: CatalogItem[] = [];
  for (const group of CAPSULE_GROUPS) {
    const groupPool = nonSportPool.filter((it) => group.cats.includes(it.cat));
    poolByGroup.set(group.name, groupPool);
    out = [...out, ...selectGroup(groupPool, group.quota, covered, profile.morphology, visuelsUtilises, strategy, out, profile.preferencesSilhouette ?? null)];
  }

  // Redistribution du reliquat (correctif 26/08/2026, signalé sur l'audit
  // des 56 capsules) : un groupe dont le pool est vide ou plus petit que son
  // quota laissait ses places perdues, jamais réattribuées. Une capsule
  // homme plafonnait ainsi à 31 pièces au lieu de 35 — les 4 places
  // "robes-combinaisons" n'ayant aucun candidat — et il en allait de même
  // pour tout style qui n'utilise pas naturellement une famille (les robes
  // en Streetwear, par exemple). Le reliquat est reversé aux groupes qui ont
  // encore du stock, dans l'ordre structurel ci-dessous, avec un plafond par
  // groupe pour ne jamais retomber sur le déséquilibre que CAPSULE_GROUPS
  // corrigeait au départ (12 hauts quand Vestes plafonnait à 1).
  // Contrairement à selectGroup, ce complément ne réserve pas de place
  // "statement" : elle l'a déjà été au premier passage.
  const REDISTRIBUTION_ORDER = ["hauts", "bas", "vestes-manteaux", "chaussures", "accessoires", "bijoux", "robes-combinaisons"];
  const totalQuota = CAPSULE_GROUPS.reduce((sum, g) => sum + g.quota, 0);
  let leftover = totalQuota - out.length;
  if (leftover > 0) {
    const chosenIds = new Set(out.map((it) => it.id));
    const restByGroup = new Map<string, CatalogItem[]>();
    const roomByGroup = new Map<string, number>();
    for (const name of REDISTRIBUTION_ORDER) {
      const group = CAPSULE_GROUPS.find((g) => g.name === name);
      if (!group) continue;
      restByGroup.set(name, (poolByGroup.get(name) || []).filter((it) => !chosenIds.has(it.id)));
      roomByGroup.set(name, Math.ceil(group.quota / 2));
    }
    // Tour de table : une pièce par groupe et par passe, jamais un groupe
    // servi jusqu'à saturation avant le suivant — sinon la totalité du
    // reliquat retombait sur les hauts (12 hauts pour 7 bas mesuré), le
    // déséquilibre même que les quotas corrigeaient.
    let progress = true;
    while (leftover > 0 && progress) {
      progress = false;
      for (const name of REDISTRIBUTION_ORDER) {
        if (leftover <= 0) break;
        if ((roomByGroup.get(name) ?? 0) <= 0) continue;
        // Même règle que selectGroup : le reliquat ne doit pas réintroduire
        // une image déjà présente dans la capsule.
        const candidates = (restByGroup.get(name) || []).filter((it) => {
          const sig = signatureVisuelle(it);
          return !sig || !visuelsUtilises.has(sig);
        });
        if (!candidates.length) continue;
        const best = pickBestMarginal(horsJumelles(candidates, out, strategy), covered, profile.morphology, strategy, out, profile.preferencesSilhouette ?? null);
        if (!best) continue;
        out = [...out, best];
        chosenIds.add(best.id);
        occasionsOf(best).forEach((o) => covered.add(o));
        const sigBest = signatureVisuelle(best);
        if (sigBest) visuelsUtilises.add(sigBest);
        restByGroup.set(name, candidates.filter((it) => it.id !== best.id));
        roomByGroup.set(name, (roomByGroup.get(name) ?? 0) - 1);
        leftover -= 1;
        progress = true;
      }
    }
  }

  // Fin du bloc à quota. Ces pièces — et elles seules — sont celles qui
  // peuvent rendre leur place quand le budget de 40 est atteint : les
  // garanties qui suivent existent chacune à la suite d'un incident constaté
  // (paliers de formalité évincés, look Cocooning sans chaussure éligible,
  // 14 capsules femme sur 16 sans collants) et ne sont jamais amputées.
  const placesQuota = new Set(out.map((it) => it.id));

  // Garde-fou formalité (étape 3) : dans les catégories structurantes, si
  // un palier de formalité existe dans le pool mais n'est représenté par
  // aucune pièce sélectionnée (le tri par couverture l'a évincé), on le
  // réintègre de force — même à faible score de couverture. Distinct de la
  // réservation "statement" ci-dessus (selectGroup) : une pièce habillée
  // peut être parfaitement sobre et non-statement (ex. pantalon de costume
  // marine uni), donc pas garantie de survivre par ce seul mécanisme.
  for (const group of CAPSULE_GROUPS) {
    if (!STRUCTURING_GROUPS.has(group.name)) continue;
    const groupPool = poolByGroup.get(group.name) || [];
    const tiersPresent = new Set(groupPool.map((it) => formalityOf(it)));
    tiersPresent.forEach((tier) => {
      const alreadyCovered = out.some((it) => group.cats.includes(it.cat) && formalityOf(it) === tier);
      if (alreadyCovered) return;
      const forced = groupPool.filter((it) => formalityOf(it) === tier).sort((a, b) => a.id - b.id)[0];
      if (forced) out = [...out, forced];
    });
  }

  // Garantit la présence d'au moins une pièce de chaque catégorie essentielle
  // dans la capsule, même si les filtres précédents les avaient toutes
  // écartées — sinon certaines tenues (superposition R-B9/R-S14, catégories
  // entières) n'auraient aucune pièce éligible pour un dressing encore vide.
  const ensure = (cat: CategoryKey) => {
    if (out.some((it) => it.cat === cat)) return;
    // meteo_min_temp/meteo_max_temp respectés ici aussi (correctif 20/08/2026)
    // — sinon ce filet de sécurité pouvait réintroduire une pièce que le
    // filtre de température venait tout juste d'exclure (constaté : des
    // collants mi-saison réapparaissant dans une capsule Été/Hiver dès que
    // plus aucun autre accessoire ne passait le filtre).
    const pool = sourcePool.filter(
      (it) =>
        it.cat === cat &&
        !excluded.has(it.id) &&
        dansLUnivers(it) &&
        (isSunny(weather) || !necessiteLeSoleil(it)) &&
        (it.meteoMinTemp == null || capsuleTemp >= it.meteoMinTemp) &&
        (it.meteoMaxTemp == null || capsuleTemp <= it.meteoMaxTemp) &&
        // Même éligibilité que la sélection principale, sinon ce filet
        // réintroduirait depuis `sourcePool` exactement ce qu'elle vient
        // d'écarter. Invariant posé le 31/08/2026 : une maille fermée ne doit
        // pas pouvoir réapparaître indirectement dans une capsule Été.
        !(seasonKey === "Été" && strategy.maillesFermeesEte !== "admises" && fermetureMaille(it) === "fermée") &&
        // Un manteau d'automne-hiver ne revient pas par ce filet dans une capsule
        // Été (01/10/2026) : sans manteau de saison retenu, `sourcePool` — non
        // filtré par saison — ressortait le premier manteau venu, d'hiver. Une
        // capsule Été sans manteau est valide ; le trench « Toutes saisons »,
        // lui, reste éligible. Le Printemps n'est pas concerné : un manteau à
        // 15° en avril reste possible.
        !(
          seasonKey === "Été" &&
          cat === "manteau" &&
          strategy.manteauHorsSaisonEte !== "admis" &&
          it.season !== bucket &&
          it.season !== "Toutes saisons"
        )
    );
    // Le rang du filet (filetSaison, 15/11/2026) : saison de la capsule ET styles du profil, puis saison seule, puis tout le pool.
    // Les couleurs choisies ne départagent qu'à l'intérieur du rang retenu — jamais une pièce hors saison parce qu'elle est de la bonne couleur.
    const deSaison = (it: CatalogItem) => it.season === bucket || it.season === "Toutes saisons";
    const duStyle = (it: CatalogItem) => !styles.length || styles.some((st) => styleFit(it, st));
    const rangs = strategy.filetSaison === "respectee" ? [pool.filter((it) => deSaison(it) && duStyle(it)), pool.filter(deSaison), pool] : [pool];
    const rang = rangs.find((r) => r.length) ?? [];
    // Les couleurs préférées d'abord, puis (levier colorimetrieCapsule seulement) celles de la saison.
    const fav = rang.filter((it) => favColors.includes(it.hex));
    const favSaison = rang.filter((it) => !!strategy.hexSaison?.has(it.hex));
    const pickFrom = fav.length ? fav : favSaison.length ? favSaison : rang;
    if (pickFrom.length) out = [...out, pickFrom[0]];
  };
  (["haut", "chaussures", "sac", "bijou", "veste", "manteau", "pull", "accessoire"] as CategoryKey[]).forEach(ensure);

  // Garantit au moins une paire de chaussures d'intérieur, indépendamment du
  // style — sinon un look Cocooning (R-B12) n'aurait aucune chaussure éligible.
  // LA PAIRE DU STYLE D'ABORD (06/11/2026, demandé : « pour les chaussons je veux couvrir chaque style », docs/capsules/chaussons/) :
  // chaque style a désormais son modèle, à côté des paires génériques qui portent tous les styles (n° 481 femme, 520 homme). La
  // garantie prenait la première paire venue — la générique — et les modèles de style ne sortaient jamais. Rang : une paire propre à
  // un style du profil, la plus spécifique (le moins d'étiquettes de style), puis une couleur préférée. Une paire moins bien rangée déjà
  // retenue par la sélection cède sa place : une seule paire d'intérieur, comme avant.
  {
    const estInterieur = (it: Item) => it.cat === "chaussures" && it.shoeType === "Chaussures d'intérieur";
    const pool = sourcePool.filter((it) => estInterieur(it) && !excluded.has(it.id) && dansLUnivers(it));
    const rang = (it: CatalogItem): number[] => [
      styles.length && it.styleTags?.some((t) => styles.includes(t)) ? 0 : 1,
      it.styleTags?.length || 99,
      favColors.includes(it.hex) ? 0 : 1,
    ];
    const avant = (a: CatalogItem, b: CatalogItem) => {
      const ra = rang(a), rb = rang(b);
      for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return ra[i] - rb[i];
      return 0;
    };
    const meilleure = [...pool].sort(avant)[0];
    const retenue = out.find(estInterieur) as CatalogItem | undefined;
    if (meilleure && !retenue) out = [...out, meilleure];
    else if (meilleure && retenue && retenue.id !== meilleure.id && avant(meilleure, retenue) < 0) {
      out = out.map((it) => (it.id === retenue.id ? meilleure : it));
    }
  }

  // Garantit une paire de collants en Automne/Hiver pour un profil femme
  // (correctif 26/08/2026, signalé : "les collants correspondent à tous les
  // styles et s'accordent avec une mini-jupe, robe, short si la température
  // est inférieure au seuil, en Automne et en Hiver"). Mesuré avant
  // correctif : 14 des 16 capsules femme × saison n'en contenaient aucune —
  // non par inéligibilité, mais parce que le groupe "accessoires" ne compte
  // que 4 places partagées avec les sacs et que des collants à occasions
  // NULL retombent sur la seule couverture "quotidien", la plus faible du
  // classement marginal. Ils perdaient systématiquement contre un foulard,
  // un cabas ou une ceinture. Hors quota, donc, exactement comme la garantie
  // chaussures d'intérieur ci-dessus : R-B19 ne peut compenser une pièce
  // courte que si la capsule contient de quoi le faire.
  //
  // Le style reste préféré mais n'est jamais bloquant (paliers ci-dessous) :
  // les collants les plus opaques ne relèvent pas de tous les vestiaires
  // — un 100 DEN thermique n'est pas une pièce Glamour — mais aucune
  // utilisatrice ne doit se retrouver jambes nues faute de correspondance.
  const capsuleBucket = seasonKey ? capsuleSeasonBucket(seasonKey) : weatherSeasonBucket(weather.temp);
  const needsCollants = profile.gender === "femme" && capsuleBucket === "Automne / Hiver";
  if (needsCollants && !out.some((it) => it.cat === "accessoire" && it.accessoireType === "Collants")) {
    const allCollants = sourcePool.filter(
      (it) =>
        it.cat === "accessoire" &&
        it.accessoireType === "Collants" &&
        !excluded.has(it.id) &&
        dansLUnivers(it)
    );
    const tempOk = (it: CatalogItem) =>
      (it.meteoMinTemp == null || capsuleTemp >= it.meteoMinTemp) && (it.meteoMaxTemp == null || capsuleTemp <= it.meteoMaxTemp);
    const styleOk = (it: CatalogItem) => !styles.length || styles.some((st) => styleFit(it, st));
    const tiers = [
      allCollants.filter((it) => styleOk(it) && tempOk(it)),
      allCollants.filter((it) => styleOk(it)),
      allCollants.filter((it) => tempOk(it)),
      allCollants,
    ];
    // Dans un palier où la météo a été relâchée, la paire la plus proche de
    // la température de la capsule prime sur le classement marginal : sans
    // ça, un Glamour en Hiver héritait du 15-20 DEN (plage 12→22 °C) plutôt
    // que du 30-40 (8→18 °C), tous deux Glamour mais l'un nettement plus
    // adapté à 6 °C. Distance nulle dès que la plage couvre la température,
    // donc sans effet sur les paliers 1 et 3.
    const tempDistance = (it: CatalogItem) =>
      Math.max(0, (it.meteoMinTemp ?? capsuleTemp) - capsuleTemp) + Math.max(0, capsuleTemp - (it.meteoMaxTemp ?? capsuleTemp));
    const tier = tiers.find((t) => t.length);
    if (tier) {
      const closest = Math.min(...tier.map(tempDistance));
      const pick = tier.filter((it) => tempDistance(it) === closest);
      out = [...out, pickBestMarginal(pick, covered, profile.morphology, strategy, out, profile.preferencesSilhouette ?? null) || pick[0]];
    }
  }

  // Une cravate quand la capsule a une chemise (09/12/2026, cf. SelectionStrategy.cravate) : R-S39 (logic.ts) ne peut en poser une sur
  // une tenue habillée que si la capsule en contient. Le style est strict : aucune cravate n'est imposée à un style qui n'en déclare pas.
  const aUneChemise = out.some((it) => it.cat === "haut" && /chemise/i.test(`${it.subtype ?? ""} ${it.name}`) && !/surchemise/i.test(`${it.subtype ?? ""} ${it.name}`));
  if (strategy.cravate === "garantie" && aUneChemise && !out.some((it) => it.cat === "accessoire" && it.accessoireType === "Cravate")) {
    const cravates = sourcePool.filter(
      (it) =>
        it.cat === "accessoire" &&
        it.accessoireType === "Cravate" &&
        !excluded.has(it.id) &&
        dansLUnivers(it) &&
        styles.length > 0 &&
        styles.some((st) => styleFit(it, st)) &&
        (it.meteoMinTemp == null || capsuleTemp >= it.meteoMinTemp) &&
        (it.meteoMaxTemp == null || capsuleTemp <= it.meteoMaxTemp)
    );
    if (cravates.length) out = [...out, pickBestMarginal(cravates, covered, profile.morphology, strategy, out, profile.preferencesSilhouette ?? null) || cravates[0]];
  }

  // Les chaussettes du style (11/12/2026, cf. SelectionStrategy.chaussettes) : hors quota, de la saison, d'un style du profil, jamais d'un autre.
  if (strategy.chaussettes === "du_style" && styles.length) {
    const deLaSaison = (it: CatalogItem) =>
      it.capsuleSeasons?.length && seasonKey ? it.capsuleSeasons.includes(seasonKey) : it.season === bucket || it.season === "Toutes saisons";
    const chaussettes = sourcePool.filter(
      (it) => estChaussettes(it) && !excluded.has(it.id) && dansLUnivers(it) && styles.some((st) => styleFit(it, st)) && deLaSaison(it) && !out.some((o) => o.id === it.id)
    );
    out = [...out, ...chaussettes];
  }

  // Une paire habillée (chaussureHabillee) dans chaque capsule femme (01/11/2026, cf. SelectionStrategy.paireHabillee) : sans elle, une
  // soirée n'a pas de chaussures (R-S25). DE LA SAISON, toujours : une sandale à talons ne vient pas en hiver ; le style d'abord, puis
  // n'importe quel style ; sans paire de saison au catalogue, rien n'est ajouté.
  if (strategy.paireHabillee === "garantie" && profile.gender === "femme" && !out.some(chaussureHabillee)) {
    const deSaison = (it: CatalogItem) =>
      it.capsuleSeasons?.length && seasonKey ? it.capsuleSeasons.includes(seasonKey) : it.season === bucket || it.season === "Toutes saisons";
    const tempOk = (it: CatalogItem) =>
      (it.meteoMinTemp == null || capsuleTemp >= it.meteoMinTemp) && (it.meteoMaxTemp == null || capsuleTemp <= it.meteoMaxTemp);
    // Une paire d'été (sandales, espadrilles) n'est pas proposée sous 15° (R-B22, logic.ts) : la garantir ici ne servirait aucune soirée.
    const eteSousLeSeuil = (it: CatalogItem) => capsuleTemp < 15 && /sandale|espadrille|tropézienne/i.test(`${it.shoeType ?? ""} ${it.name}`);
    const pourLaSoiree = (it: CatalogItem) => !it.occasion?.length || it.occasion.includes("soiree");
    const paires = sourcePool.filter(
      (it) =>
        chaussureHabillee(it) &&
        !excluded.has(it.id) &&
        dansLUnivers(it) &&
        deSaison(it) &&
        tempOk(it) &&
        !eteSousLeSeuil(it) &&
        pourLaSoiree(it)
    );
    const styleOk = (it: CatalogItem) => !styles.length || styles.some((st) => styleFit(it, st));
    const palier = [paires.filter(styleOk), paires].find((t) => t.length);
    if (palier) out = [...out, pickBestMarginal(palier, covered, profile.morphology, strategy, out, profile.preferencesSilhouette ?? null) || palier[0]];
  }

  // Bloc Sport (étape 4) : toutes les pièces Sport du pool (déjà filtrées
  // par saison/température/genre/style comme le reste, cf. curated)
  // s'ajoutent telles quelles par-dessus le bloc non-Sport — comptées dans
  // le total global de la capsule, mais toujours présentes, jamais
  // soumises au tri qualitatif ci-dessus (même logique que la garantie
  // chaussures d'intérieur juste au-dessus pour le Cocooning).
  // Le sport par étiquette de style (31/10/2026, cf. SelectionStrategy.sportParStyle) : une pièce de sport propre à un style (les
  // pièces de sport Créatif) n'entre que dans ce style ; le sport commun, qui porte tous les styles, entre partout comme avant.
  const sportDeLEtiquette = (it: CatalogItem) => isSportEssential(it) || !it.styleTags?.length || styles.some((st) => it.styleTags!.includes(st));
  const sportRetenu =
    !styles.length || strategy.sportParStyle === "commun"
      ? sportPool
      : strategy.sportParStyle === "par_style"
        ? sportDuStyle(sportPool, styles, isSportEssential)
        : sportPool.filter(sportDeLEtiquette);
  out = [...out, ...sportRetenu];

  // Application du budget (étape 5). Le plafond n'est PAS une troncature des
  // dernières pièces sélectionnées : celles-ci ne sont pas les moins
  // importantes, et couper à l'aveugle ferait sauter aussi bien un palier de
  // formalité qu'une occasion unique. Le budget se paie sur le bloc à quota,
  // et uniquement sur les pièces dont le retrait ne coûte rien :
  //   — aucune occasion perdue pour la capsule ;
  //   — pas la dernière pièce de sa catégorie ;
  //   — pas la dernière de son palier de formalité dans sa catégorie.
  // C'est la mécanique du « la garantie consomme une place du quota » : si
  // aucune garantie ne se déclenche, la redistribution a déjà rendu la place
  // et rien n'est retiré ici.
  out = respecterBudget(out, placesQuota);

  return out;
}

/**
 * Ramène une capsule sous CAPSULE_MAX_PIECES en ne retirant que des pièces
 * sans valeur marginale, prises dans le bloc à quota (`liberables`) et de la
 * plus récemment sélectionnée à la plus ancienne — les premières retenues
 * sont celles qui ont ouvert le plus d'occasions.
 *
 * Si aucune pièce ne remplit ces conditions, la capsule reste au-dessus du
 * plafond : mieux vaut une capsule à 41 pièces qu'une capsule à 40 privée
 * d'une occasion ou d'un palier de formalité. Mesuré sur les 24 capsules
 * femme × saison, ce cas ne se présente pas.
 */
function respecterBudget(pieces: CatalogItem[], liberables: Set<number>): CatalogItem[] {
  let courant = pieces;
  while (courant.length > CAPSULE_MAX_PIECES) {
    let cible = -1;
    for (let i = courant.length - 1; i >= 0; i--) {
      const it = courant[i];
      if (!liberables.has(it.id)) continue;
      const reste = courant.filter((_, j) => j !== i);
      const occReste = new Set<OccasionKey>();
      reste.forEach((r) => occasionsOf(r).forEach((o) => occReste.add(o)));
      if (occasionsOf(it).some((o) => !occReste.has(o))) continue;
      if (!reste.some((r) => r.cat === it.cat)) continue;
      const palier = formalityOf(it);
      if (!reste.some((r) => r.cat === it.cat && formalityOf(r) === palier)) continue;
      cible = i;
      break;
    }
    if (cible < 0) break;
    courant = courant.filter((_, j) => j !== cible);
  }
  return courant;
}

/**
 * POURQUOI UNE PIÈCE N'ENTRE PAS DANS UNE CAPSULE DE RÉFÉRENCE (12/12/2026, demandé dans l'administration : « pourquoi j'ai des pièces
 * qui ne sont dans aucune capsule ? »). Rejoue, pour un profil d'un seul style, les filtres de computeDefaultCapsule ci-dessus, dans leur
 * ordre et avec leurs seuils de relâchement, et rend le premier qui écarte la pièce ; si elle les passe tous, elle a été battue dans sa
 * famille et la raison cite les pièces retenues. À TENIR EN PHASE avec computeDefaultCapsule : un test vérifie qu'une pièce dite
 * « dans la capsule » y est, et qu'une pièce écartée n'y est pas.
 */
export type RaisonHorsCapsule =
  | { type: "dans_la_capsule" }
  | { type: "univers" }
  | { type: "soleil" }
  | { type: "maille_ete" }
  | { type: "saison"; attendue: Season }
  | { type: "temperature"; temperature: number; min?: number; max?: number }
  | { type: "style" }
  | { type: "battue"; famille: string; retenues: CatalogItem[] };

export function raisonHorsCapsule(piece: CatalogItem, profile: Profile, saison: CapsuleSeason, sourcePool: CatalogItem[]): RaisonHorsCapsule {
  const capsule = computeDefaultCapsule(profile, representativeWeatherFor(saison), [], saison, sourcePool);
  if (capsule.some((it) => it.id === piece.id)) return { type: "dans_la_capsule" };
  const meteo = representativeWeatherFor(saison);
  let base = sourcePool.filter((it) => !estPieceDeValise(it));
  if (!isSunny(meteo)) {
    if (necessiteLeSoleil(piece)) return { type: "soleil" };
    base = base.filter((it) => !necessiteLeSoleil(it));
  }
  if (!estDansLUnivers(piece, profile.gender)) return { type: "univers" };
  base = filtrerParUnivers(base, profile.gender);
  if (saison === "Été") {
    if (fermetureMaille(piece) === "fermée") return { type: "maille_ete" };
    base = base.filter((it) => fermetureMaille(it) !== "fermée");
  }
  const bucket = capsuleSeasonBucket(saison);
  const dansLaSaison = (it: CatalogItem) => it.season === bucket || it.season === "Toutes saisons";
  const seasonFit = base.filter(dansLaSaison);
  if (seasonFit.length >= 16) {
    if (!dansLaSaison(piece)) return { type: "saison", attendue: bucket };
    base = seasonFit;
  }
  const t = REPRESENTATIVE_TEMP[saison];
  const dansLaTemperature = (it: CatalogItem) => (it.meteoMinTemp == null || t >= it.meteoMinTemp) && (it.meteoMaxTemp == null || t <= it.meteoMaxTemp);
  const tempFit = base.filter(dansLaTemperature);
  if (tempFit.length >= 16) {
    if (!dansLaTemperature(piece)) return { type: "temperature", temperature: t, min: piece.meteoMinTemp ?? undefined, max: piece.meteoMaxTemp ?? undefined };
    base = tempFit;
  }
  const libelles = (profile.styles ?? []).map((id) => STYLE_ID_TO_CATALOG_LABEL[id as StyleId]).filter(Boolean);
  const curated = libelles.length ? base.filter((it) => libelles.some((st) => styleFit(it, st))) : base;
  if (curated.length >= 18 && !libelles.some((st) => styleFit(piece, st))) return { type: "style" };
  const groupe = CAPSULE_GROUPS.find((g) => g.cats.includes(piece.cat));
  // Les pièces de sport (formalité 0) forment un bloc à part, qui ne concourt pas avec les autres : elles ne l'ont pas battue.
  const memeFamille = (it: CatalogItem) => (groupe ? groupe.cats.includes(it.cat) : it.cat === piece.cat) && formalityOf(it) !== 0;
  return { type: "battue", famille: groupe?.name ?? piece.cat, retenues: capsule.filter(memeFamille) };
}
