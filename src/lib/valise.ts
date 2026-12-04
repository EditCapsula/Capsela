import type { CoupePreferee } from "./preferencesSilhouette";
import { ORDRE_PIECES } from "./ordrePieces";
import { meilleurTirageMorphologique } from "./silhouetteRonde";
import { previsionPour, type Prevision } from "./prevision";
import { elementProgramme, filtrerParContrainte, type Contrainte, type ItemProgramme } from "./programmeValise";
import { ajouterCouverture, ajouterVesteDePluie, estImpermeableDeValise, estJourneeDeMarche, estPieceDeValise, estRandonnee, estRobeDePlage, estVesteDePluie, piecesPourLaSituation, poolDeBaignade, poolDecontracte, poolDeRandonnee, sansTenueDeSport } from "./piecesDeValise";
import { CHALEUR_HORS_SAISON, saisonCalendairePour, saisonCapsuleDuJour, weatherForDay } from "./capsule";
import type { Weather } from "./data";
import type { ColorimetrieMoteur } from "./colorimetrieMoteur";
import { candidatsDeRemplacement, categoriesManquantes, clePrincipale, estContexteMaison, generateOutfitWithFallback } from "./logic";
import { composeWardrobePool } from "./selectors";
import type { CapsuleSeason, CategoryKey, Item, OccasionKey, ShoeType } from "./types";

/*
 * PRÉPARER SA VALISE — module pur (lot 1, 27/09/2026, docs/valise.md).
 *
 * Le principe de la maquette : « Une valise. Plus de looks. Moins de pièces. »
 * Ce module choisit QUELLES PIÈCES DU DRESSING emporter ; les looks, eux,
 * viennent toujours du moteur unique (`generateOutfitWithFallback`), appelé
 * sur ces pièces. Il n'y a donc pas de second moteur de tenues : il y a un
 * choix de pièces, puis le moteur existant qui compose avec elles.
 *
 * Tout ce qui s'affiche est COMPTÉ, jamais estimé : « 12 pièces · 9 looks »,
 * ce sont 9 tenues réellement produites par le moteur avec ces 12 pièces
 * (la formule combinatoire « N looks possibles » a été retirée de Capsule le
 * 22/09/2026 pour s'être trompée de ×0,5 à ×1,7).
 */

// ── Bagages ──────────────────────────────────────────────────────────────

export type TailleBagage = "S" | "M" | "L" | "XL";

/**
 * CAPACITÉ PAR TAILLE — ARBITRAGE ÉDITORIAL du 27/09/2026 (proposé, validé
 * par la propriétaire), révisé le 09/10/2026 : la capacité n'est plus un
 * nombre de pièces mais un VOLUME, en unités d'encombrement (t-shirt plié = 1,
 * cf. UNITES_PAR_CATEGORIE). Chaussures, sacs et accessoires compris : tout ce
 * qui entre dans le bagage compte. Elle ne dépend que de la taille, quel que
 * soit le transport.
 *
 * Le troisième terme de BAGAGES est le nombre de pièces ORDINAIRES que la
 * valise contient environ (1,8 unité par pièce en moyenne) : c'est lui que
 * l'écran annonce, en « environ ». Il ne gouverne rien.
 */
export const BAGAGES: [TailleBagage, string, number][] = [
  ["S", "Cabine souple", 8],
  ["M", "Cabine", 12],
  // Libellés du brief de refonte (27/09/2026) : « Soute moyenne » et
  // « Grande soute » se lisaient mal (« Grande suite »). Capacités inchangées.
  ["L", "Grande valise", 18],
  ["XL", "Très grande valise", 24],
];

/**
 * L'ENCOMBREMENT D'UNE PIÈCE — ARBITRAGE ÉDITORIAL du 09/10/2026 (barème
 * proposé puis validé par la propriétaire, ordres de grandeur : ni mesuré ni
 * pesé). Unité : un t-shirt plié. Une catégorie ne se généralise pas : un
 * manteau pèse plus qu'un blazer, des chaussures plus qu'un sac.
 */
export const UNITES_PAR_CATEGORIE: Record<CategoryKey, number> = {
  haut: 1,
  short: 1,
  jupe: 1,
  bijou: 0.25,
  accessoire: 0.5,
  robe: 1.5,
  combinaison: 1.5,
  pantalon: 2,
  jean: 2,
  pull: 2,
  sac: 2,
  veste: 2.5,
  chaussures: 3,
  manteau: 4,
};

export const unitesDe = (cat: CategoryKey): number => UNITES_PAR_CATEGORIE[cat];

/** Le volume d'un ensemble de pièces, en unités. */
export const volumeDe = (pieces: Pick<Item, "cat">[]): number => pieces.reduce((t, p) => t + unitesDe(p.cat), 0);

/** Unités moyennes d'une pièce : sert seulement à dire « environ N pièces » à partir d'un volume. */
export const UNITES_MOYENNES_PAR_PIECE = 1.8;

/** Capacité en unités : S 14, M 22, L 32, XL 44 — la même place qu'avant pour un mélange moyen de pièces. */
export const CAPACITE_UNITES: Record<TailleBagage, number> = { S: 14, M: 22, L: 32, XL: 44 };

export const capaciteDe = (t: TailleBagage) => CAPACITE_UNITES[t];

/** Nombre de pièces ordinaires que contient environ une valise — l'affichage, jamais le calcul. */
export const piecesTypiques = (t: TailleBagage) => BAGAGES.find(([k]) => k === t)![2];

/**
 * LA CIBLE D'UNE VALISE (04/10/2026, demandée : « on est partie sur un nombre de pièces par type de valise »).
 * Jusqu'ici la capacité n'était qu'un plafond, et l'écran disait « prête » pour 1 pièce sur 18. Elle devient aussi une
 * cible : une valise n'est dite « prête » qu'à partir de 70 % de sa capacité, arrondie au supérieur — depuis le
 * 09/10/2026 en unités de volume (S 10, M 16, L 23, XL 31). Le 70 % est une PROPOSITION du 04/10/2026, à confirmer :
 * ARBITRAGE ÉDITORIAL, pas une mesure. Le plafond, lui, ne change pas (« On allège un peu ? » au-delà).
 */
export const PART_CIBLE_VALISE = 0.7;
export const cibleDeVolume = (t: TailleBagage) => Math.ceil(capaciteDe(t) * PART_CIBLE_VALISE);
export const libelleBagage = (t: TailleBagage) => BAGAGES.find(([k]) => k === t)![1];

/**
 * LES TROIS FORMATS PROPOSÉS (12/11/2026, brief 2.3, point 9 : « les tailles proposées sont trop abstraites »). Des bagages qu'on
 * reconnaît, avec des dimensions INDICATIVES — jamais présentées comme une norme : chaque compagnie fixe les siennes, et l'app ne les
 * vérifie pas (hors du périmètre de la 2.3).
 *
 * Ils reprennent les capacités déjà arbitrées (27/09 et 09/10/2026) plutôt que d'en inventer : la cabine 55 × 35 × 25 est la valise M,
 * la soute moyenne la L, la grande soute la XL. La S (« Cabine souple ») n'est plus proposée ; une valise déjà enregistrée en S se
 * relit telle quelle. Le rapport des volumes réels (environ 1 : 1,8 : 2,5 entre ces trois formats) est plus large que celui des
 * capacités (1 : 1,45 : 2) — signalé à la propriétaire, non changé : la capacité est une règle de calcul arbitrée.
 */
export const FORMATS_BAGAGE: { taille: TailleBagage; nom: string; dimensions: string; usage: string }[] = [
  { taille: "M", nom: "Bagage cabine", dimensions: "Environ 55 × 35 × 25 cm", usage: "Il voyage avec toi, au plus juste." },
  { taille: "L", nom: "Bagage en soute moyen", dimensions: "Environ 65 à 70 cm de haut", usage: "La valise à enregistrer, de la place pour varier." },
  { taille: "XL", nom: "Grand bagage en soute", dimensions: "Environ 75 à 80 cm de haut", usage: "Le plus grand : manteaux, chaussures et tenues habillées." },
];

/** Le nom du bagage dans une phrase (« ton bagage cabine ») ; la S d'une valise ancienne garde son libellé. */
export const nomBagage = (t: TailleBagage): string => (FORMATS_BAGAGE.find((f) => f.taille === t)?.nom ?? "bagage cabine souple").toLowerCase();
/** Le même, en début de phrase. */
export const NomBagage = (t: TailleBagage): string => {
  const n = nomBagage(t);
  return n.charAt(0).toUpperCase() + n.slice(1);
};

// ── Types de séjour ──────────────────────────────────────────────────────

export type TypeSejour =
  | "plage"
  | "city_break"
  | "nature"
  | "week_end"
  | "professionnel"
  | "road_trip"
  | "evenement"
  | "montagne"
  | "detente"
  | "multi_activites"
  | "autre";

/**
 * Visuels éditoriaux des types de séjour (fournis le 27/09/2026, unisexes,
 * sans texte intégré). « Autre » n'en a pas. Ici plutôt que dans l'écran
 * Valise depuis le 28/09/2026 : la carte de « Mes planifications » les montre
 * aussi (demandé : « un visuel édito illustrant le type de vacances choisi »).
 */
export const VISUEL_SEJOUR: Partial<Record<TypeSejour, string>> = {
  plage: "/editorial/sejours/sejour_plage.webp",
  city_break: "/editorial/sejours/sejour_city_break.webp",
  nature: "/editorial/sejours/sejour_nature.webp",
  week_end: "/editorial/sejours/sejour_week_end.webp",
  professionnel: "/editorial/sejours/sejour_professionnel.webp",
  road_trip: "/editorial/sejours/sejour_road_trip.webp",
  evenement: "/editorial/sejours/sejour_evenement.webp",
  montagne: "/editorial/sejours/sejour_montagne.webp",
  detente: "/editorial/sejours/sejour_detente.webp",
  multi_activites: "/editorial/sejours/sejour_multi_activites.webp",
};

/**
 * LE TYPE DE SÉJOUR NE FAIT QU'UNE CHOSE : présélectionner les occasions de
 * la question suivante (« Qu'est-ce qui est prévu ? »), qui restent toutes
 * modifiables. Il n'entre pas dans le moteur, qui ne connaît que des
 * occasions — le dire autrement serait faux.
 *
 * ARBITRAGE ÉDITORIAL du 27/09/2026, type par type (liste de la maquette,
 * « provisoire, à valider ») : il ne s'étend pas à un type ajouté plus tard
 * sans le même examen.
 */
export const SEJOURS: [TypeSejour, string, OccasionKey[]][] = [
  ["plage", "Plage / resort", ["quotidien", "soiree"]],
  ["city_break", "City break", ["quotidien", "soiree"]],
  ["nature", "Nature / randonnée", ["quotidien", "sport"]],
  ["week_end", "Week-end", ["quotidien", "soiree"]],
  ["professionnel", "Professionnel", ["travail_formel"]],
  ["road_trip", "Road trip", ["quotidien"]],
  ["evenement", "Événement", ["evenement_perso", "quotidien"]],
  ["montagne", "Montagne / ski", ["quotidien", "sport", "cocooning"]],
  ["detente", "Détente", ["quotidien", "cocooning"]],
  ["multi_activites", "Multi-activités", ["quotidien", "sport", "soiree"]],
  ["autre", "Autre", []],
];

export const libelleSejour = (t: TypeSejour) => SEJOURS.find(([k]) => k === t)![1];

/** Occasions présélectionnées pour un type de séjour. */
export const occasionsDuSejour = (t: TypeSejour | null): OccasionKey[] => (t ? [...SEJOURS.find(([k]) => k === t)![2]] : []);

/** Ce que le moteur reçoit quand la question des occasions est passée : la présélection du séjour, sinon le quotidien. */
export function occasionsRetenues(choisies: OccasionKey[], sejour: TypeSejour | null): OccasionKey[] {
  if (choisies.length) return choisies;
  const defaut = occasionsDuSejour(sejour);
  return defaut.length ? defaut : ["quotidien"];
}

// ── Dates ────────────────────────────────────────────────────────────────

/** AAAA-MM-JJ → Date locale à midi (à l'abri des changements d'heure). */
export const dateDe = (jour: string) => new Date(`${jour}T12:00:00`);

/** Les jours du séjour, départ et retour compris. */
export function joursDuSejour(depart: string, retour: string): string[] {
  const out: string[] = [];
  const d = dateDe(depart);
  const fin = dateDe(retour);
  const deux = (n: number) => String(n).padStart(2, "0");
  while (d <= fin && out.length < DUREE_MAX_JOURS) {
    out.push(`${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`);
    d.setDate(d.getDate() + 1);
  }
  return out;
}

/** Au-delà, la valise n'est plus une valise : un séjour de trois semaines se prépare autrement. */
export const DUREE_MAX_JOURS = 21;

/** « 5 jours · 4 nuits », « 1 jour ». */
export function libelleDuree(nbJours: number): string {
  if (nbJours <= 1) return "1 jour";
  const nuits = nbJours - 1;
  return `${nbJours} jours · ${nuits} ${nuits > 1 ? "nuits" : "nuit"}`;
}

// ── Situations ───────────────────────────────────────────────────────────

/** La météo d'un jour du séjour, et si elle vient d'une prévision sur place. */
export interface MeteoJour {
  jour: string;
  temp: number;
  label: string;
  prevue: boolean;
  /**
   * Vrai quand ce jour a reçu les TEMPÉRATURES HABITUELLES du lieu à cette date (climatologie, moyenne des cinq années précédentes,
   * fetchClimat) et non une prévision (31/10/2026) : l'écran peut alors les dire, comme telles, pour des dates passées ou hors de
   * l'horizon de prévision. Absent : prévision, ou repli sur la météo d'aujourd'hui (rien de vrai à dire du lieu).
   */
  habituelle?: boolean;
  /** Risque de pluie (%) et indice UV maximal du jour, quand la prévision les donne (04/12/2026) ; absents sinon. */
  pluie?: number | null;
  uv?: number | null;
  /** Les températures habituelles basse et haute de ce jour (avec `habituelle`). */
  tempMin?: number;
  tempMax?: number;
}

/**
 * Une situation = une occasion sous une météo. C'est ce que la valise doit
 * couvrir : au moins un look par situation, si le dressing le permet.
 */
export interface SituationValise {
  occasion: OccasionKey;
  meteo: Weather;
  jours: string[];
  /** La contrainte des sous-occasions qu'elle sert (chaleur, marche, outdoor) — filtre du pool, jamais une règle du moteur. */
  contrainte?: Contrainte;
  /** Les occasions du programme que ce look-type sert : plage et piscine partagent une situation, pas deux tenues. */
  sousIds?: string[];
  /** Un trajet ou une journée de marche d'un séjour qui compte une randonnée : la paire de randonnée y est proposée (06/11/2026, piecesDeValise.ts). */
  avecRandonnee?: true;
  /**
   * Une pluie PRÉVUE sur l'un de ses jours (07/11/2026) : une vraie prévision, jamais les températures habituelles ni la météo
   * d'aujourd'hui. La veste de pluie n'est proposée qu'alors (piecesDeValise.ts, ajouterVesteDePluie).
   */
  pluiePrevue?: true;
  /**
   * Le niveau de formalité visé pour ce contexte de vacances (PLANCHERS_VACANCES, 11/11/2026), quand le levier est demandé. Absent :
   * celui de l'occasion mère (effectiveFormality), comme avant.
   */
  plancher?: number;
}

/**
 * LES NIVEAUX DE FORMALITÉ D'UN SÉJOUR (11/11/2026, fixés par la propriétaire : « je ne souhaite pas que Capsela considère
 * automatiquement qu'une soirée ou un restaurant nécessite une tenue habillée. Le niveau doit dépendre du contexte réel de l'occasion »).
 *   · trajet aller / retour : 1 (décontracté, le confort d'abord) ;
 *   · soirée décontractée, restaurant classique : 2 (casual chic) ;
 *   · soirée festive, restaurant chic : 3 (business casual) ;
 *   · soirée habillée, événement : 4 (habillé).
 * Les entrées du programme ne disent pas aujourd'hui si un restaurant est chic ni si une soirée est habillée : « Restaurant & soirée »
 * (restaurant, dîner, sortie) reçoit donc le niveau 2 ; une Soirée datée (événement) le niveau 3 ; une cérémonie le niveau 4. Le
 * restaurant chic et la soirée habillée demanderont un choix d'ambiance que l'écran ne propose pas encore. Mesuré avant toute bascule
 * (scripts/valise-variete.audit.ts) : la production ne le demande pas.
 */
export const PLANCHERS_VACANCES: Record<string, number> = {
  trajet: 1,
  restaurant: 2,
  diner: 2,
  sortie_vacances: 2,
  ceremonie: 4,
};
/** Le niveau d'une Soirée DATÉE (un événement du séjour) : festive, 3. */
export const PLANCHER_SOIREE_DATEE = 3;

/** Le niveau de vacances d'un groupe d'entrées du programme : le plus exigeant d'entre elles, ou rien si aucune n'en a. */
export function plancherDesEntrees(sousIds: readonly string[]): number | undefined {
  const niveaux = sousIds.map((id) => PLANCHERS_VACANCES[id]).filter((n): n is number => n != null);
  return niveaux.length ? Math.max(...niveaux) : undefined;
}

/**
 * Les jours de même météo (même saison de date, température à 3° près, même
 * condition) ne font qu'une situation par occasion : cinq jours de 20° au
 * soleil n'appellent pas cinq tenues de soirée différentes pour être couverts.
 */
/**
 * Les jours de même météo, regroupés (saison du jour, température à 3° près, condition).
 *
 * LA SAISON D'UN JOUR DU SÉJOUR SUIT SA TEMPÉRATURE (06/11/2026, signalé : une valise pour Pékin fin novembre, -3° à 6° habituels,
 * recevait des pièces d'automne — « il faut adapter la capsule saisonnière et choisir des pièces hiver »). La saison du CALENDRIER
 * entrait d'office dans les saisons admises du jour (weatherForDay) : l'Automne à 2°. C'est désormais celle de la capsule du séjour
 * (saisonCapsuleDuJour : la température, bornée par le calendrier sous la vraie chaleur), si bien qu'un jour dont la température
 * contredit le calendrier n'admet que la saison de sa température (Hiver à 2° en novembre, Été à 28° en janvier) ; un jour qui
 * s'accorde au calendrier est inchangé. Valise seulement : la tenue du jour chez soi garde la règle du 30/09/2026.
 */
export function groupesMeteo(meteos: MeteoJour[]): { meteo: Weather; jours: string[] }[] {
  const groupes = new Map<string, { meteo: Weather; jours: string[] }>();
  for (const m of meteos) {
    const saison = saisonCapsuleDuJour(m.temp, saisonCalendairePour(dateDe(m.jour)));
    const cle = `${saison}|${Math.round(m.temp / 3)}|${m.label}`;
    const g = groupes.get(cle);
    if (g) g.jours.push(m.jour);
    else groupes.set(cle, { meteo: weatherForDay(m.temp, m.label, saison, CHALEUR_HORS_SAISON), jours: [m.jour] });
  }
  return [...groupes.values()];
}

export function situationsDuSejour(occasions: OccasionKey[], meteos: MeteoJour[]): SituationValise[] {
  const out: SituationValise[] = [];
  for (const occasion of occasions) for (const g of groupesMeteo(meteos)) out.push({ occasion, meteo: g.meteo, jours: g.jours });
  return out;
}

/**
 * LES SITUATIONS D'UN PROGRAMME (phase B, 04/10/2026). Les occasions du programme qui partagent la même mère ET la même
 * contrainte ne font QU'UNE situation par météo : plage et piscine (Quotidien, chaleur) demandent une tenue, pas deux — le
 * moteur ne compose pas une tenue complète différente pour chaque occasion. Un trajet ne se joue que le jour du départ et
 * celui du retour : sa météo est celle de ces deux jours. Programme vide : le repli d'avant (situationsDuSejour).
 */
export function situationsDuProgramme(
  programme: readonly ItemProgramme[],
  meteos: MeteoJour[],
  repli: OccasionKey[],
  /** Les niveaux de formalité des contextes de vacances (PLANCHERS_VACANCES) : levier de mesure, la production ne le demande pas. */
  options?: { planchersVacances?: boolean }
): SituationValise[] {
  const elements = programme.flatMap((it) => {
    const e = elementProgramme(it.id);
    return e ? [e] : [];
  });
  if (!elements.length) return situationsDuSejour(repli, meteos);
  const tries = [...meteos].sort((a, b) => a.jour.localeCompare(b.jour));
  const extremes = tries.length ? [tries[0], tries[tries.length - 1]].filter((m, i, l) => l.findIndex((x) => x.jour === m.jour) === i) : [];
  const parGroupe = new Map<string, { mere: OccasionKey; contrainte?: Contrainte; trajet: boolean; sousIds: string[] }>();
  for (const e of elements) {
    // Avec les niveaux de vacances, deux entrées de niveaux différents ne partagent pas une situation (le moteur ne vise qu'un niveau).
    const niveau = options?.planchersVacances ? (PLANCHERS_VACANCES[e.id] ?? "") : "";
    const cle = `${e.mere}|${e.contrainte ?? ""}|${e.creneau === "trajet" ? "t" : ""}|${niveau}`;
    const g = parGroupe.get(cle);
    if (g) g.sousIds.push(e.id);
    else parGroupe.set(cle, { mere: e.mere, contrainte: e.contrainte, trajet: e.creneau === "trajet", sousIds: [e.id] });
  }
  const randonnee = elements.some((e) => e.id === "randonnee");
  const pluvieux = new Set(tries.filter((m) => pluieAnnoncee([m])).map((m) => m.jour));
  const out: SituationValise[] = [];
  for (const g of parGroupe.values()) {
    for (const m of groupesMeteo(g.trajet ? extremes : tries)) {
      out.push({
        occasion: g.mere,
        meteo: m.meteo,
        jours: m.jours,
        ...(g.contrainte ? { contrainte: g.contrainte } : {}),
        sousIds: g.sousIds,
        ...(options?.planchersVacances && plancherDesEntrees(g.sousIds) != null ? { plancher: plancherDesEntrees(g.sousIds) } : {}),
        ...((g.trajet || g.contrainte === "marche") && randonnee ? { avecRandonnee: true as const } : {}),
        ...(m.jours.some((j) => pluvieux.has(j)) ? { pluiePrevue: true as const } : {}),
      });
    }
  }
  return out;
}

/** Amplitude des températures prévues, ou null quand aucun jour n'a de prévision. */
/** Les températures habituelles du séjour (jours `habituelle`), de la plus basse à la plus haute ; null s'il n'y en a pas. */
export function amplitudeHabituelle(meteos: MeteoJour[]): { min: number; max: number; jours: number } | null {
  const h = meteos.filter((m) => m.habituelle);
  if (!h.length) return null;
  return { min: Math.min(...h.map((m) => m.tempMin ?? m.temp)), max: Math.max(...h.map((m) => m.tempMax ?? m.temp)), jours: h.length };
}

export function amplitudePrevue(meteos: MeteoJour[]): { min: number; max: number; jours: number } | null {
  const prevues = meteos.filter((m) => m.prevue);
  if (!prevues.length) return null;
  const t = prevues.map((m) => m.temp);
  return { min: Math.min(...t), max: Math.max(...t), jours: prevues.length };
}

// ── Composition ──────────────────────────────────────────────────────────

/** Une tenue produite par le moteur : ses pièces, et si l'occasion a dû être élargie (à dire à l'écran). */
export interface TenueMoteur {
  ids: number[];
  elargie: boolean;
  /**
   * Le moteur a dû descendre sous le niveau de formalité de l'occasion (formalityDowngraded, 11/11/2026). Ne sert qu'à la composition
   * variée (composerValiseVariee, levier `adaptation`) : une tenue ainsi relâchée n'est pas « adaptée » à son activité.
   */
  palierBaisse?: boolean;
}

/** Tire une tenue pour une situation dans un pool donné — le moteur par défaut, remplaçable en test. */
export type Generateur = (pool: Item[], s: SituationValise) => TenueMoteur | null;

/**
 * PAS DE MOCASSINS NI DE DERBIES EN VACANCES (19/10/2026, demandé : « c'est trop sérieux pour des vacances s'il n'y a pas d'événements
 * professionnels », précisé : « ce sont les mocassins et derbies qui sont concernés »). Dans une valise, ces deux types de chaussures
 * ne servent qu'aux looks d'un événement professionnel (Travail · Bureau) ; pour toute autre situation (quotidien, voyage, soirée…), ils
 * sortent du pool avant le moteur — ils ne sont donc emportés que si le séjour compte un événement professionnel. Lus sur le type de
 * chaussure déclaré. ARBITRAGE ÉDITORIAL, instruit sur ces deux types : les babies, escarpins, bottines… ne sont pas concernés sans
 * nouvel examen (AGENTS.md, point 7).
 */
const TROP_SERIEUSES_EN_VACANCES: readonly ShoeType[] = ["Mocassins", "Derbies"];
export const tropSerieusePourLesVacances = (i: Item): boolean =>
  i.cat === "chaussures" && Boolean(i.shoeType && TROP_SERIEUSES_EN_VACANCES.includes(i.shoeType));
export const sansChaussuresSerieusesHorsTravail = (pool: Item[], occasion: OccasionKey): Item[] =>
  occasion === "travail_formel" ? pool : pool.filter((i) => !tropSerieusePourLesVacances(i));

export function generateurMoteur(
  couleurs: string[],
  genre: "femme" | "homme" | null,
  /** Colorimétrie du profil (30/09/2026) — cf. generateOutfit. */
  colorimetrie: ColorimetrieMoteur | null = null,
  /**
   * Les pièces de baignade du profil, réservées à la valise (06/11/2026, piecesDeValise.ts). Ajoutées au pool des seules situations
   * de plage, piscine ou spa : le pool de la valise, reconstitué catégorie par catégorie, les perdrait sinon au profit d'un short ou
   * d'un haut du dressing.
   */
  piecesValise: Item[] = [],
  /** La morphologie du profil (15/11/2026) : la règle de la silhouette ronde s'applique aux looks de la valise (meilleurTirageMorphologique). */
  morphologie: string | null = null,
  /** Les coupes préférées du profil (16/11/2026, R-S31) : comptent dans le meilleur tirage quand leur règle est allumée. */
  coupesPreferees: readonly CoupePreferee[] | null = null
): Generateur {
  return (poolComplet, s) => {
    // Les pièces réservées de cette situation seulement (baignade, randonnée, pluie) : piecesPourLaSituation. Une veste de pluie du
    // dressing passe devant la veste imperméable de la valise, qui n'entre alors pas (07/11/2026).
    const vesteDePluieAuDressing = poolComplet.some((p) => estVesteDePluie(p) && !estPieceDeValise(p));
    const reservees = piecesPourLaSituation(piecesValise, s).filter((p) => !(vesteDePluieAuDressing && estImpermeableDeValise(p)));
    const avecBain = [...poolComplet, ...reservees.filter((p) => !poolComplet.some((q) => q.id === p.id))];
    // La robe de plage ne passe pas par le moteur (une pièce entière, elle remplacerait le maillot) : elle couvre le maillot ensuite.
    const robes = avecBain.filter(estRobeDePlage);
    // La contrainte de la situation (chaleur, marche, outdoor) restreint le pool ; le moteur, lui, ne change pas. En baignade, la tenue
    // de bain et sa couverture tiennent lieu de vêtements (poolDeBaignade).
    const brut = sansChaussuresSerieusesHorsTravail(filtrerParContrainte(poolDeRandonnee(poolDeBaignade(avecBain, s), s), s.contrainte, s.meteo), s.occasion);
    // Un trajet, une randonnée : une tenue décontractée, jamais de blazer (06/11/2026, poolDecontracte).
    const decontracte = s.occasion === "voyage" || estRandonnee(s) ? poolDecontracte(brut) : brut;
    // Hors randonnée, la paire de randonnée se porte avec des vêtements ordinaires (06/11/2026, sansTenueDeSport).
    const pool = estJourneeDeMarche(s) && !estRandonnee(s) ? sansTenueDeSport(decontracte) : decontracte;
    const t = composer(pool, s.occasion, s.meteo, s, robes);
    if (t || !estRandonnee(s)) return t;
    // UNE RANDONNÉE SANS TENUE DE SPORT (06/11/2026, signalé : deux journées de randonnée « Aucun look de ta valise ne répond encore à
    // cette occasion »). Le moteur Sport n'admet que des vêtements et un sac de sport ; une valise qui n'en a pas reçoit une tenue de
    // marche décontractée, toujours avec la paire de randonnée (poolDeRandonnee), dite élargie. Le premier choix reste la tenue de sport.
    const marche = poolDecontracte(sansChaussuresSerieusesHorsTravail(filtrerParContrainte(poolDeRandonnee(avecBain, s), "marche", s.meteo), "quotidien"));
    const repli = composer(marche, "quotidien", s.meteo, s, []);
    return repli ? { ...repli, elargie: true } : null;
  };

  function composer(poolBrut: Item[], occasion: OccasionKey, meteo: Weather, s: SituationValise, robes: Item[]): TenueMoteur | null {
    const pool = poolBrut.filter((p) => !estRobeDePlage(p));
    if (!pool.length) return null;
    // Le niveau du contexte de vacances, quand la situation en porte un (PLANCHERS_VACANCES) ; sinon celui de l'occasion, comme avant.
    const leviers = s.plancher != null ? { plancher: s.plancher } : undefined;
    const r = meilleurTirageMorphologique(
      () => generateOutfitWithFallback(pool, meteo, occasion, "Présentiel", undefined, couleurs, genre, undefined, leviers, colorimetrie),
      pool,
      morphologie,
      undefined,
      undefined,
      coupesPreferees
    );
    if (r.noCompleteOutfit || !r.ids.length) return null;
    // Les chaussures et le sac ajoutés suivent les règles du moteur (météo, occasion, couleur, saison) : 12/10/2026, demandé « tenir compte des règles du moteur ».
    const ids = completerChaussuresEtSac(r.ids, pool, undefined, { occasion, meteo }, (s.sousIds ?? []).includes("spa"));
    if (!ids) return null;
    const couvert = ajouterCouverture(ids, [...pool, ...robes.filter((r) => !pool.some((p) => p.id === r.id))], s);
    return { ids: ajouterVesteDePluie(couvert, pool, s), elargie: r.occasionRelachee, ...(r.formalityDowngraded ? { palierBaisse: true } : {}) };
  }
}

/**
 * UN LOOK DE VALISE A TOUJOURS UNE PAIRE DE CHAUSSURES ET UN SAC (04/10/2026, demandé : « pour les looks de valise, il faut
 * toujours une paire de chaussures et un sac » — un look « Top · midi » sans chaussures ni sac ne se porte pas en voyage).
 * Le moteur reste celui des tenues du jour ; la valise exige davantage : si sa tenue manque de chaussures ou de sac, une
 * pièce de ce type, prise dans la valise (le pool), la complète. Sans pièce de ce type, la tenue n'est pas un look de valise
 * (null) — « Optimise ta valise » dit alors ce qui manque. La pièce ajoutée est tirée au hasard parmi celles du pool, comme
 * le moteur tire ses tenues : plusieurs tirages font apparaître plusieurs paires.
 */
export function completerChaussuresEtSac(
  ids: number[],
  pool: Item[],
  hasard: () => number = Math.random,
  /**
   * Avec ce contexte (12/10/2026, demandé : « tenir compte des règles du moteur »), les candidates sont celles que le moteur accepterait pour
   * cette pièce (candidatsDeRemplacement : météo, occasion, saison, couleur, formalité, coupe, style) et non plus n'importe quelle paire ou
   * sac du pool — qui pouvait être des sandales sous la pluie ou des baskets avec une tenue habillée. Aucune candidate acceptée : pas de look.
   * Sans contexte, comportement d'origine.
   */
  moteur?: { occasion: OccasionKey; meteo: Weather },
  /** Une journée de spa : des tongs ou des claquettes conviennent aussi (07/11/2026, estTong). */
  spa = false
): number[] | null {
  const sortie = [...ids];
  // UN LOOK « CHEZ SOI » (Cocooning : le spa du séjour, 07/11/2026, signalé : les journées de spa d'une valise toujours sans look — la
  // valise exigeait un sac que le moteur y refuse, R-B14). Ni sac, ni chaussures obligatoires (arbitré : « pour le spa les tongs
  // suffisent même si ce n'est pas obligatoire ») : des chaussures d'intérieur, des tongs au spa, sinon pieds nus.
  const chezSoi = Boolean(moteur && estContexteMaison(moteur.occasion));
  for (const cat of ["chaussures", "sac"] as const) {
    if (sortie.some((id) => pool.find((p) => p.id === id)?.cat === cat)) continue;
    if (cat === "sac" && chezSoi) continue;
    const dejaLa = pool.filter((p) => sortie.includes(p.id));
    const acceptes = moteur
      ? candidatsDeRemplacement(dejaLa, pool.filter((p) => !sortie.includes(p.id)), -1, cat, moteur.occasion, "Présentiel", "Verre", moteur.meteo).filter((p) => p.cat === cat)
      : pool.filter((p) => p.cat === cat && !sortie.includes(p.id));
    const candidats = cat === "chaussures" && chezSoi && spa ? [...acceptes, ...pool.filter((p) => estTong(p) && !acceptes.includes(p) && !sortie.includes(p.id))] : acceptes;
    if (!candidats.length && chezSoi) continue;
    if (!candidats.length) return null;
    sortie.push(candidats[Math.min(candidats.length - 1, Math.floor(hasard() * candidats.length))].id);
  }
  return sortie;
}

/** Des tongs ou des claquettes, lues sur le nom ou le type (l'app n'a pas de type « Tongs ») : rien n'est deviné. */
export const estTong = (it: Pick<Item, "cat" | "name" | "subtype">): boolean => it.cat === "chaussures" && /\b(tongs?|claquettes?)\b/i.test(`${it.name} ${it.subtype ?? ""}`);

/** Un look qui ne sert que des situations « chez soi » (Cocooning : le spa du séjour). */
export const lookChezSoi = (l: Pick<LookValise, "situations">, situations: readonly Pick<SituationValise, "occasion">[]): boolean =>
  l.situations.length > 0 && l.situations.every((i) => situations[i] != null && estContexteMaison(situations[i].occasion));

/**
 * Une tenue qui a des chaussures ET un sac — la règle des looks de valise (valises gardées avant le 04/10/2026 comprises). Exception
 * (07/11/2026) : un look « chez soi » (spa) n'a besoin ni de sac (R-B14) ni de chaussures (`chezSoi`, ou des chaussures d'intérieur).
 */
export const lookAChaussuresEtSac = (ids: number[], pieces: Item[], chezSoi = false): boolean => {
  if (chezSoi) return true;
  const portees = ids.map((id) => pieces.find((p) => p.id === id)).filter((p): p is Item => !!p);
  const chaussures = portees.filter((p) => p.cat === "chaussures");
  if (!chaussures.length) return false;
  return portees.some((p) => p.cat === "sac") || chaussures.every((p) => p.shoeType === "Chaussures d'intérieur");
};

export interface LookValise {
  ids: number[];
  /** Occasions (indices de situations) auxquelles ce look répond. */
  situations: number[];
  elargie: boolean;
}

interface Candidat {
  cle: string;
  ids: number[];
  situations: Set<number>;
  elargie: boolean;
}

/** Tirages par situation : le moteur est aléatoire, plusieurs tirages font apparaître les combinaisons réelles. */
export const TIRAGES_PAR_SITUATION = 10;
/** Étape 4 de composerValise : au plus deux pièces nouvelles par look ajouté, un look pour deux jours. ARBITRAGE ÉDITORIAL du 22/10/2026. */
export const VARIETE_PIECES_MAX = 2;

function tirer(pool: Item[], situations: SituationValise[], generer: Generateur, tirages: number): Map<string, Candidat> {
  const candidats = new Map<string, Candidat>();
  situations.forEach((s, i) => {
    for (let n = 0; n < tirages; n++) {
      const t = generer(pool, s);
      if (!t) continue;
      const ids = [...new Set(t.ids)].filter((id) => pool.some((p) => p.id === id)).sort((a, b) => a - b);
      if (!ids.length) continue;
      // Deux tenues qui ne diffèrent que par un accessoire sont le même look.
      const cle = clePrincipale(ids, pool) || ids.join(",");
      const c = candidats.get(cle);
      if (c) {
        c.situations.add(i);
        c.elargie = c.elargie && t.elargie;
      } else candidats.set(cle, { cle, ids, situations: new Set([i]), elargie: t.elargie });
    }
  });
  return candidats;
}

const nouvelles = (ids: number[], sac: Set<number>) => ids.filter((id) => !sac.has(id)).length;
/** Le volume ajouté au sac par ces pièces, en unités. */
const volumeNouveau = (ids: number[], sac: Set<number>, poids: Map<number, number>) =>
  ids.filter((id) => !sac.has(id)).reduce((t, id) => t + (poids.get(id) ?? 1), 0);
const volumeDuSac = (sac: Set<number>, poids: Map<number, number>) => [...sac].reduce((t, id) => t + (poids.get(id) ?? 1), 0);
const contenu = (ids: number[], sac: Set<number>) => ids.every((id) => sac.has(id));

export interface ResultatValise {
  pieceIds: number[];
  looks: LookValise[];
  /** Situations qu'aucun look ne couvre avec ces pièces. */
  situationsSansLook: number[];
}

/**
 * Les looks d'un ensemble de pièces : de nouveaux tirages du moteur sur ces
 * seules pièces, plus les tenues déjà tirées qui y tiennent entièrement.
 * Sert au résultat comme au retrait d'une pièce.
 */
export function looksDeLaValise(
  pieceIds: number[],
  dressing: Item[],
  situations: SituationValise[],
  generer: Generateur,
  dejaTires: Iterable<{ ids: number[]; situations: Iterable<number>; elargie: boolean }> = [],
  tirages = TIRAGES_PAR_SITUATION
): ResultatValise {
  const sac = new Set(pieceIds);
  const pool = dressing.filter((i) => sac.has(i.id));
  const candidats = tirer(pool, situations, generer, tirages);
  for (const t of dejaTires) {
    if (!contenu(t.ids, sac)) continue;
    const cle = clePrincipale(t.ids, pool) || [...t.ids].sort((a, b) => a - b).join(",");
    const c = candidats.get(cle);
    if (c) for (const i of t.situations) c.situations.add(i);
    else candidats.set(cle, { cle, ids: [...t.ids], situations: new Set(t.situations), elargie: t.elargie });
  }
  const looks = [...candidats.values()]
    .map((c) => ({ ids: c.ids, situations: [...c.situations].sort((a, b) => a - b), elargie: c.elargie }))
    // Par situation d'abord (l'ordre des occasions choisies), les looks
    // francs avant les élargis.
    .sort((a, b) => a.situations[0] - b.situations[0] || Number(a.elargie) - Number(b.elargie));
  const couvertes = new Set(looks.flatMap((l) => l.situations));
  return {
    pieceIds: [...sac].filter((id) => pool.some((p) => p.id === id)),
    looks,
    situationsSansLook: situations.map((_, i) => i).filter((i) => !couvertes.has(i)),
  };
}

/**
 * CHOIX DES PIÈCES — glouton, en trois temps.
 *
 * 1. COUVRIR. Tant qu'une situation n'a pas de look, on ajoute la tenue qui
 *    en couvre une en ajoutant le MOINS de pièces nouvelles (à égalité, celle
 *    qui couvre le plus de situations d'un coup). Jamais au-delà de la
 *    capacité : une situation qui n'y tient pas reste sans look, et l'écran
 *    le dit.
 * 2. ALLÉGER. Le glouton peut garder une pièce devenue inutile (la robe
 *    prise pour la soirée avant que le pantalon du quotidien ne la couvre
 *    aussi). On retire toute pièce dont l'absence garde chaque situation
 *    couverte et ne coûte pas plus d'un look.
 * 3. ENRICHIR. Tant que la valise a moins d'un look par jour du séjour, on
 *    ajoute la tenue qui rapporte le plus de looks par pièce ajoutée (au
 *    moins un). Au-delà, seulement si elle en rapporte au moins deux par
 *    pièce — « plus de looks, moins de pièces ». La capacité est un plafond,
 *    pas un objectif : une valise légère qui couvre tout est une bonne valise.
 * 4. VARIER (22/10/2026). Une occasion de plusieurs jours reçoit des looks jusqu'à un look pour deux jours, chacun pour au plus
 *    deux pièces nouvelles et dans la capacité.
 *
 * Seuils (un look par jour, deux looks par pièce) : ARBITRAGE ÉDITORIAL du
 * 27/09/2026, à revoir sur des dressings réels.
 */
export function composerValise(
  dressing: Item[],
  situations: SituationValise[],
  capacite: number,
  generer: Generateur,
  tirages = TIRAGES_PAR_SITUATION,
  /** Couture d'audit (22/10/2026) : `sansVariete` reproduit la composition d'avant l'étape 4. La production ne la renseigne jamais. */
  leviers?: { sansVariete?: boolean }
): ResultatValise {
  const candidats = [...tirer(dressing, situations, generer, tirages).values()];
  const sac = new Set<number>();
  const couvertes = new Set<number>();
  // La capacité est un volume (unités d'encombrement) ; les ratios « looks par pièce » restent comptés en pièces.
  const poids = new Map(dressing.map((i) => [i.id, unitesDe(i.cat)]));

  // 1. Couvrir.
  for (;;) {
    let meilleur: Candidat | null = null;
    let score: [number, number] = [Infinity, -1];
    for (const c of candidats) {
      const gain = [...c.situations].filter((i) => !couvertes.has(i)).length;
      if (!gain) continue;
      const n = nouvelles(c.ids, sac);
      if (volumeDuSac(sac, poids) + volumeNouveau(c.ids, sac, poids) > capacite) continue;
      if (n < score[0] || (n === score[0] && gain > score[1])) {
        meilleur = c;
        score = [n, gain];
      }
    }
    if (!meilleur) break;
    meilleur.ids.forEach((id) => sac.add(id));
    meilleur.situations.forEach((i) => couvertes.add(i));
  }

  const looksDans = (ens: Set<number>) => candidats.filter((c) => contenu(c.ids, ens));
  const couvre = (ens: Set<number>) => {
    const cov = new Set(looksDans(ens).flatMap((c) => [...c.situations]));
    return [...couvertes].every((i) => cov.has(i));
  };

  // 2. Alléger : d'abord les pièces qui coûtent le moins de looks.
  for (;;) {
    const nbAvant = looksDans(sac).length;
    let retiree: number | null = null;
    let perte = Infinity;
    for (const id of sac) {
      const essai = new Set([...sac].filter((x) => x !== id));
      if (!couvre(essai)) continue;
      const p = nbAvant - looksDans(essai).length;
      if (p <= 1 && p < perte) {
        retiree = id;
        perte = p;
      }
    }
    if (retiree == null) break;
    sac.delete(retiree);
  }

  // 3. Enrichir.
  const objectif = new Set(situations.flatMap((s) => s.jours)).size;
  for (;;) {
    const nbLooks = looksDans(sac).length;
    const seuil = nbLooks < objectif ? 1 : 2;
    let meilleur: Candidat | null = null;
    let ratio = 0;
    for (const c of candidats) {
      const n = nouvelles(c.ids, sac);
      if (!n || volumeDuSac(sac, poids) + volumeNouveau(c.ids, sac, poids) > capacite) continue;
      const essai = new Set([...sac, ...c.ids]);
      const gain = candidats.filter((x) => !contenu(x.ids, sac) && contenu(x.ids, essai)).length;
      if (gain / n > ratio) {
        meilleur = c;
        ratio = gain / n;
      }
    }
    if (!meilleur || ratio < seuil) break;
    meilleur.ids.forEach((id) => sac.add(id));
  }

  // 4. VARIER (22/10/2026, signalé : la même tenue du soir chaque soir). Une occasion qui revient sur plusieurs jours reçoit des looks
  //    jusqu'à un look pour deux jours, chacun pour au plus VARIETE_PIECES_MAX pièces nouvelles et dans la capacité : le moins coûteux,
  //    à égalité celui qui sert le plus de ses situations. L'étape 3 ne les ajoutait pas, car un look de plus pour deux pièces reste sous
  //    son seuil de deux looks par pièce.
  if (!leviers?.sansVariete) {
    const occasions = [...new Set(situations.map((s) => s.occasion))];
    for (const occ of occasions) {
      const siennes = situations.flatMap((s, i) => (s.occasion === occ ? [i] : []));
      const jours = new Set(siennes.flatMap((i) => situations[i].jours));
      if (jours.size < 2) continue;
      const servent = (c: Candidat) => siennes.some((i) => c.situations.has(i));
      // Un look pour deux jours au plus : la cible de l'occasion. Une occasion sans aucun look n'est pas l'affaire de cette étape.
      const cible = Math.ceil(jours.size / 2);
      for (;;) {
        const nb = looksDans(sac).filter(servent).length;
        if (nb === 0 || nb >= cible) break;
        let meilleur: Candidat | null = null;
        let score: [number, number] = [Infinity, -1];
        for (const c of candidats) {
          if (!servent(c) || contenu(c.ids, sac)) continue;
          const n = nouvelles(c.ids, sac);
          if (n > VARIETE_PIECES_MAX || volumeDuSac(sac, poids) + volumeNouveau(c.ids, sac, poids) > capacite) continue;
          const gain = siennes.filter((i) => c.situations.has(i)).length;
          if (n < score[0] || (n === score[0] && gain > score[1])) {
            meilleur = c;
            score = [n, gain];
          }
        }
        if (!meilleur) break;
        meilleur.ids.forEach((id) => sac.add(id));
      }
    }
  }

  // Une pièce qui ne figure dans aucun look final (un accessoire tiré avec
  // une tenue dont le moteur a ensuite rendu la variante sans lui) ne gagne
  // pas sa place dans le bagage : on la laisse au placard.
  const r = looksDeLaValise([...sac], dressing, situations, generer, candidats, tirages);
  const utiles = new Set(r.looks.flatMap((l) => l.ids));
  if (r.pieceIds.every((id) => utiles.has(id))) return r;
  return { ...r, pieceIds: r.pieceIds.filter((id) => utiles.has(id)) };
}

// ── Lecture du résultat ──────────────────────────────────────────────────

/** Dans combien de looks de la valise figure chaque pièce. */
export function looksParPiece(looks: LookValise[]): Map<number, number> {
  const m = new Map<number, number>();
  for (const l of looks) for (const id of l.ids) m.set(id, (m.get(id) ?? 0) + 1);
  return m;
}

/** Une pièce « polyvalente » revient dans au moins 3 looks de la valise — définition affichée telle quelle. */
export const SEUIL_POLYVALENTE = 3;

export function nbPolyvalentes(looks: LookValise[]): number {
  return [...looksParPiece(looks).values()].filter((n) => n >= SEUIL_POLYVALENTE).length;
}

export type EtatJauge = "legere" | "optimisee" | "presque_pleine" | "depassee";

/** Les 4 états de la jauge (maquette 06b). Aucun n'est une alerte : même dépassée, on propose d'alléger. */
export function etatJauge(volume: number, capacite: number): EtatJauge {
  if (volume > capacite) return "depassee";
  const r = volume / capacite;
  if (r <= 0.5) return "legere";
  if (r <= 0.85) return "optimisee";
  return "presque_pleine";
}

export const LIBELLE_JAUGE: Record<EtatJauge, string> = {
  legere: "Valise légère",
  optimisee: "Optimisée",
  presque_pleine: "Presque pleine",
  depassee: "Capacité dépassée",
};

/** Groupes de l'onglet Pièces, dans l'ordre de la maquette. */
export const GROUPES_VALISE: [string, CategoryKey[]][] = [
  ["Hauts", ["haut", "pull"]],
  ["Bas", ["pantalon", "jean", "jupe", "short"]],
  ["Robes & combinaisons", ["robe", "combinaison"]],
  ["Vestes & manteaux", ["veste", "manteau"]],
  ["Chaussures", ["chaussures"]],
  // Six familles dans la valise (07/11/2026, refonte : « Sacs et accessoires » réunis) ; le dressing garde les siennes (dressingEcran.ts).
  ["Sacs & accessoires", ["sac", "bijou", "accessoire"]],
];

// ── Ajuster la valise ────────────────────────────────────────────────────

/**
 * ALLÉGER UNE VALISE TROP PLEINE (« Optimiser », après un ajout qui dépasse
 * la capacité) : on retire, une à une, la pièce qui figure dans le moins de
 * looks, jusqu'à revenir à la capacité. Rend les pièces à retirer, dans
 * l'ordre, avec les looks que chacune emporte avec elle.
 */
export function allegement(
  pieceIds: number[],
  looks: LookValise[],
  capacite: number,
  /** Le volume d'une pièce, en unités ; une unité par pièce à défaut. */
  poids: (id: number) => number = () => 1
): { id: number; looksPerdus: number }[] {
  let restants = [...looks];
  let dans = [...pieceIds];
  const out: { id: number; looksPerdus: number }[] = [];
  while (dans.reduce((t, id) => t + poids(id), 0) > capacite) {
    const parPiece = looksParPiece(restants);
    const id = dans.reduce((m, x) => ((parPiece.get(x) ?? 0) < (parPiece.get(m) ?? 0) ? x : m));
    const looksPerdus = restants.filter((l) => l.ids.includes(id)).length;
    out.push({ id, looksPerdus });
    restants = restants.filter((l) => !l.ids.includes(id));
    dans = dans.filter((x) => x !== id);
  }
  return out;
}

/**
 * REMPLACER une pièce : les pièces du dressing du même groupe (Hauts, Bas…)
 * absentes de la valise, chacune avec le nombre de looks que la valise
 * aurait en l'échangeant — compté par le moteur, pas estimé. Les meilleures
 * d'abord.
 */
export function alternatives(
  id: number,
  pieceIds: number[],
  dressing: Item[],
  situations: SituationValise[],
  generer: Generateur,
  tirages = 6,
  /** La capacité de la valise (unités) : une pièce qui la ferait dépasser est rendue avec `tient: false`, jamais acceptée en silence. */
  capacite?: number
): { item: Item; looks: number; tient: boolean }[] {
  const piece = dressing.find((p) => p.id === id);
  if (!piece) return [];
  const groupe = GROUPES_VALISE.find(([, cats]) => cats.includes(piece.cat))?.[1] ?? [piece.cat];
  const reste = pieceIds.filter((x) => x !== id);
  const volumeReste = reste.reduce((n, x) => n + unitesDe(dressing.find((p) => p.id === x)?.cat ?? "haut"), 0);
  return dressing
    .filter((p) => groupe.includes(p.cat) && !pieceIds.includes(p.id))
    .map((p) => ({
      item: p,
      looks: looksDeLaValise([...reste, p.id], dressing, situations, generer, [], tirages).looks.length,
      tient: capacite === undefined || volumeReste + unitesDe(p.cat) <= capacite,
    }))
    .sort((a, b) => Number(b.tient) - Number(a.tient) || b.looks - a.looks);
}

// ── Présentation du résultat (refonte du 27/09/2026) ─────────────────────

/** Les occasions d'un look : celles des situations auxquelles il répond, dans l'ordre, sans doublon. */
export function occasionsDuLook(l: LookValise, situations: SituationValise[]): OccasionKey[] {
  return [...new Set(l.situations.map((i) => situations[i]?.occasion).filter((o): o is OccasionKey => !!o))];
}

/** Les occasions que la valise couvre réellement : au moins un look pour chacune. */
export function occasionsCouvertes(looks: LookValise[], situations: SituationValise[]): OccasionKey[] {
  return [...new Set(looks.flatMap((l) => occasionsDuLook(l, situations)))];
}

/** Les occasions auxquelles une pièce sert : celles des looks où elle figure. */
export function occasionsDeLaPiece(id: number, looks: LookValise[], situations: SituationValise[]): OccasionKey[] {
  return occasionsCouvertes(
    looks.filter((l) => l.ids.includes(id)),
    situations
  );
}

const CATEGORIE_COURTE: Record<CategoryKey, string> = {
  haut: "haut",
  pull: "pull",
  pantalon: "pantalon",
  jean: "jean",
  jupe: "jupe",
  short: "short",
  robe: "robe",
  combinaison: "combinaison",
  veste: "veste",
  manteau: "manteau",
  chaussures: "chaussures",
  sac: "sac",
  bijou: "bijou",
  accessoire: "accessoire",
};
const ORDRE_RESUME = ORDRE_PIECES; // ordrePieces.ts : le même ordre que l'affichage des tenues

/**
 * Le nom d'un look, fait de ses pièces : « Chemise · Pantalon · Mocassins ·
 * Sac ». La maquette titre « City day » ou « Dîner en ville » : aucune donnée
 * ne fournit ces noms, on dit ce que le look contient. Le sous-type ou le
 * type de chaussure quand il est connu, la catégorie sinon.
 *
 * 19/10/2026 (demandé : « la jupe ne s'appelle que midi, ce n'est pas très clair ») : pour une jupe, une robe, un short, un pantalon
 * ou une combinaison, un sous-type qui ne nomme pas la pièce (« Midi », « Chemise ») est précédé de sa catégorie : « Jupe midi »,
 * « Robe chemise ». Et chaque pièce prend une majuscule : « T-shirt · Jupe midi · Mocassins · Sac ».
 */
const CATEGORIE_A_NOMMER: CategoryKey[] = ["jupe", "robe", "short", "pantalon", "combinaison"];
function nomDansLeLook(p: Item): string {
  if (p.cat === "chaussures") return (p.shoeType ?? CATEGORIE_COURTE.chaussures).toLowerCase();
  const sousType = p.subtype?.toLowerCase();
  if (!sousType) return CATEGORIE_COURTE[p.cat];
  const categorie = CATEGORIE_COURTE[p.cat];
  return CATEGORIE_A_NOMMER.includes(p.cat) && !sousType.includes(categorie) ? `${categorie} ${sousType}` : sousType;
}
/**
 * Les pièces d'un look dans l'ordre où on les lit : les vêtements d'abord (robe, combinaison, haut, pull, bas, veste, manteau), puis
 * chaussures, sac, bijoux et accessoires. Le même ordre pour le nom du look et ses miniatures (07/11/2026, demandé : « dans les premières
 * pièces de la tenue on voit en premier les pièces principales de la tenue, et non pas les accessoires »). Tri stable : à catégorie
 * égale, l'ordre du look est gardé.
 */
export function dansLOrdreDuLook<T extends Pick<Item, "cat">>(pieces: readonly T[]): T[] {
  return [...pieces].sort((a, b) => ORDRE_RESUME.indexOf(a.cat) - ORDRE_RESUME.indexOf(b.cat));
}

export function resumeLook(pieces: Item[]): string {
  const mots = dansLOrdreDuLook(pieces).map(nomDansLeLook);
  return [...new Set(mots)].map((m) => m.charAt(0).toUpperCase() + m.slice(1)).join(" · ");
}

/**
 * Le conseil sous la météo prévue (étape 1) — ARBITRAGE ÉDITORIAL du
 * 27/09/2026, à partir des seules températures et conditions PRÉVUES : rien
 * n'est dit quand il n'y a pas de prévision.
 */
/**
 * LA MÉTÉO PRÉVUE DU SÉJOUR, TELLE QU'ELLE EST AUJOURD'HUI (04/10/2026, signalé : « sois juste sur la météo »).
 *
 * `valise.meteos` est la météo figée AU CALCUL de la valise — c'est ce que le moteur a reçu, et on n'y touche pas.
 * Mais ce qu'on AFFICHE comme prévision doit venir de la prévision du moment : une valise ouverte trois jours après
 * son calcul ne présente plus comme « prévus » des jours qui sont passés, ni une température d'avant-hier.
 * Seuls les jours que la prévision couvre rendent une entrée ; un jour passé, ou au-delà de l'horizon, n'en rend
 * aucune — jamais une valeur de repli. Sans prévision (hors ligne, mode démo, ville inconnue) : liste vide.
 */
export function meteosPrevuesDuSejour(prevision: Prevision | null, jours: string[]): MeteoJour[] {
  if (!prevision) return [];
  return jours.flatMap((jour) => {
    const m = previsionPour(prevision, jour, "Toute la journée");
    return m ? [{ jour, temp: m.temp, label: m.label, prevue: true }] : [];
  });
}

/** De la pluie dans la PRÉVISION du séjour (jamais dans une météo de repli) : faux quand aucun jour n'est prévu ou que le ciel est sec. */
export function pluieAnnoncee(meteos: MeteoJour[]): boolean {
  return meteos.some((m) => m.prevue && /pluie|pluvieux|averse|orage|bruine/i.test(m.label));
}

export function conseilMeteo(meteos: MeteoJour[]): string | null {
  const prevues = meteos.filter((m) => m.prevue);
  if (!prevues.length) return null;
  const min = Math.min(...prevues.map((m) => m.temp));
  const max = Math.max(...prevues.map((m) => m.temp));
  const pluie = pluieAnnoncee(meteos);
  const base =
    max < 8
      ? "Temps froid, prévois des pièces chaudes."
      : max < 15
        ? "Temps frais, prévois des couches."
        : min >= 23
          ? "Temps chaud, privilégie les matières légères."
          : "Températures douces, prévois des couches légères.";
  return pluie ? `${base} De la pluie est prévue.` : base;
}

// ── Compléter le dressing (27/09/2026) ───────────────────────────────────

const TOUTES_CATEGORIES: CategoryKey[] = ["haut", "pull", "pantalon", "jean", "jupe", "short", "robe", "combinaison", "veste", "manteau", "chaussures", "sac", "bijou", "accessoire"];

export interface Manque {
  occasion: OccasionKey;
  /** Catégories que le moteur a dû prendre dans la capsule pour composer ce look — ce qui manque au dressing. */
  categories: CategoryKey[];
  /**
   * Les pièces de la capsule elles-mêmes (11/10/2026, « option A ») : des SUGGESTIONS, pas des pièces possédées. Elles ne sont jamais dans la
   * valise ni dans son volume ; l'écran les montre « à ajouter ».
   */
  pieces: Item[];
  /** Le dressing a de quoi, mais pas la valise : c'est la capacité qui manque, pas une pièce. */
  capacite: boolean;
}

/**
 * CE QUI MANQUE AU DRESSING, pour chaque occasion restée sans look.
 *
 * La valise ne puise que dans le dressing. Pour dire quoi ajouter sans
 * l'inventer, on demande au moteur le look de cette situation dans le pool
 * habituel de l'app (composeWardrobePool : la capsule complète les catégories
 * que le dressing n'a pas, ou pas pour cette occasion). Les catégories des
 * pièces venues de la capsule sont ce qui manque. Si le moteur compose le
 * look avec le dressing seul, c'est la place qui a manqué dans la valise.
 */
export function categoriesPourCompleter(
  dressing: Item[],
  capsule: Item[],
  situations: SituationValise[],
  indicesSansLook: number[],
  generer: Generateur
): Manque[] {
  const out: Manque[] = [];
  const idsDressing = new Set(dressing.map((i) => i.id));
  for (const i of indicesSansLook) {
    const s = situations[i];
    if (!s || out.some((m) => m.occasion === s.occasion)) continue;
    const pool = composeWardrobePool(dressing, capsule, TOUTES_CATEGORIES, { completerPourOccasion: s.occasion });
    const t = generer(pool, s);
    if (!t) continue;
    const venues = t.ids.map((id) => pool.find((p) => p.id === id)).filter((p): p is Item => !!p && !idsDressing.has(p.id));
    const categories = [...new Set(venues.map((p) => p.cat))];
    out.push({ occasion: s.occasion, categories, pieces: venues, capacite: categories.length === 0 });
  }
  return out;
}

/*
 * LE PLAFOND DE SUGGESTIONS EST LEVÉ (05/11/2026, demandé : « une valise devrait être entièrement faite si besoin avec les pièces de la
 * capsule si les pièces du dressing ne couvrent pas en totalité le besoin »). Il limitait les pièces de capsule à la moitié des pièces
 * possédées de la valise (arbitrage du 11/10/2026) : un dressing de trois pièces ne pouvait recevoir que deux suggestions, et la valise
 * restait à moitié vide. Le dressing garde la priorité — il compose d'abord seul, puis chaque ajout préfère ses pièces — mais la
 * capsule complète désormais jusqu'au besoin entier.
 */

export interface ValiseCompletee extends ResultatValise {
  /** Les pièces de la CAPSULE entrées dans la valise parce que le dressing ne suffisait pas — jamais des pièces possédées. */
  suggestionIds: number[];
}

/**
 * COMPLÉTER LA VALISE AVEC LA CAPSULE QUAND LE DRESSING NE SUFFIT PAS (11/10/2026, demandé : « capsule dans la valise si les pièces du
 * dressing ne permettent pas de compléter une valise »).
 *
 * Deux besoins, dans cet ordre (05/11/2026 : « entièrement faite si besoin avec les pièces de la capsule ») :
 *
 * 1. LES OCCASIONS. Une occasion du séjour qu'AUCUN look du dressing ne couvre, ou que seuls des looks élargis couvrent : le moteur
 *    compose le look dans le pool habituel de l'app (composeWardrobePool : la capsule complète ce que le dressing n'a pas) ; ses pièces
 *    entrent si le volume le permet. Si le moteur compose le look avec le dressing seul, c'est la place qui manque : rien n'entre.
 * 2. LE VOLUME (`cible`, la cible « prête » du bagage, cibleDeVolume). Tant que la valise est sous sa cible, des looks tirés dans le
 *    dressing et la capsule réunis y entrent, dans la capacité : d'abord ceux qui demandent le moins de pièces de capsule (le dressing
 *    passe devant), puis le moins de pièces nouvelles, puis ceux qui servent le plus de situations.
 *
 * Un dressing qui couvre tout et remplit la valise : rien n'est ajouté. Les pièces de capsule sont marquées suggestions (`suggestionIds`) ;
 * elles comptent dans le volume (une fois ajoutées au dressing, elles prendront de la place) et l'écran les dit « à ajouter ».
 */
export function completerAvecCapsule(
  dressing: Item[],
  capsule: Item[],
  situations: SituationValise[],
  r: ResultatValise,
  capacite: number,
  generer: Generateur,
  /** La cible de volume du bagage (cibleDeVolume). Absente : seules les occasions sont complétées, comme avant le 05/11/2026. */
  cible?: number
): ValiseCompletee {
  const rien: ValiseCompletee = { ...r, suggestionIds: [] };
  // Une occasion « faiblement couverte » : tous ses looks sont ÉLARGIS (le dressing n'a pas de pièce déclarée pour elle). La capsule peut
  // la compléter, à condition d'apporter au moins une pièce que le dressing n'a pas (le look composé reste dit « élargi » si le moteur
  // l'a relâché : le drapeau du moteur ne dit pas si la capsule améliore la couverture, il n'est donc pas un critère).
  const faibles = new Set<number>();
  situations.forEach((_, i) => {
    const siens = r.looks.filter((l) => l.situations.includes(i));
    if (siens.length > 0 && siens.every((l) => l.elargie)) faibles.add(i);
  });
  const aTraiter = [...r.situationsSansLook, ...faibles];
  const idsDressing = new Set(dressing.map((i) => i.id));
  const tous = new Map([...capsule, ...dressing].map((i) => [i.id, i]));
  const volumeDe_ = (ids: Iterable<number>) => [...ids].reduce((n, id) => n + unitesDe(tous.get(id)?.cat ?? "haut"), 0);
  const sousLaCible = (ids: Iterable<number>) => cible !== undefined && volumeDe_(ids) < Math.min(cible, capacite);
  if (capsule.length === 0 || (aTraiter.length === 0 && !sousLaCible(r.pieceIds))) return rien;
  const sac = new Set(r.pieceIds);
  const suggerees = new Set<number>();
  const tirees: { ids: number[]; situations: number[]; elargie: boolean }[] = [];
  const dites = new Set<OccasionKey>();
  for (const i of aTraiter) {
    const s = situations[i];
    if (!s || dites.has(s.occasion)) continue;
    dites.add(s.occasion);
    // D'abord avec ce que la valise a déjà (dressing + suggestions déjà retenues) : une pièce de capsule déjà ajoutée pour une autre
    // occasion est réutilisée plutôt que doublée par une seconde, redondante.
    const dejaLa = [...dressing, ...[...suggerees].map((id) => tous.get(id)!)];
    const reuse = suggerees.size ? generer(dejaLa, s) : null;
    const pool = reuse ? dejaLa : composeWardrobePool(dressing, capsule, TOUTES_CATEGORIES, { completerPourOccasion: s.occasion });
    const t = reuse ?? generer(pool, s);
    if (!t) continue;
    const nouveaux = t.ids.filter((id) => !sac.has(id));
    const venues = nouveaux.filter((id) => !idsDressing.has(id) && tous.has(id));
    // Le dressing seul compose ce look : c'est la place qui manque, la capsule n'y change rien. (Un look refait avec des suggestions
    // déjà retenues n'ajoute aucune pièce de capsule, mais couvre l'occasion : il entre dans la valise.)
    if (venues.length === 0 && !reuse) continue;
    if (volumeDe_(sac) + volumeDe_(nouveaux) > capacite) continue;
    nouveaux.forEach((id) => sac.add(id));
    venues.forEach((id) => suggerees.add(id));
    const siennes = situations.map((x, k) => (x.occasion === s.occasion ? k : -1)).filter((k) => k >= 0);
    tirees.push({ ids: t.ids, situations: siennes, elargie: t.elargie });
  }
  // 2. Le volume : la valise remplie jusqu'à sa cible, le dressing d'abord.
  let candidats: Candidat[] = [];
  if (sousLaCible(sac)) {
    candidats = [...tirer([...tous.values()], situations, generer, TIRAGES_PAR_SITUATION).values()];
    const deCapsule = (ids: number[]) => ids.filter((id) => !sac.has(id) && !idsDressing.has(id)).length;
    while (sousLaCible(sac)) {
      let meilleur: Candidat | null = null;
      let score: [number, number, number] = [Infinity, Infinity, -1];
      for (const c of candidats) {
        const n = nouvelles(c.ids, sac);
        if (!n || volumeDe_(sac) + volumeDe_(c.ids.filter((id) => !sac.has(id))) > capacite) continue;
        const k: [number, number, number] = [deCapsule(c.ids), n, c.situations.size];
        if (k[0] < score[0] || (k[0] === score[0] && (k[1] < score[1] || (k[1] === score[1] && k[2] > score[2])))) {
          meilleur = c;
          score = k;
        }
      }
      if (!meilleur) break;
      for (const id of meilleur.ids) {
        sac.add(id);
        if (!idsDressing.has(id)) suggerees.add(id);
      }
    }
  }
  if (sac.size === r.pieceIds.length) return rien;
  const pool = [...dressing, ...[...suggerees].map((id) => tous.get(id)!)];
  const refait = looksDeLaValise([...sac], pool, situations, generer, [...r.looks, ...tirees, ...candidats.filter((c) => contenu(c.ids, sac))]);
  return { ...refait, suggestionIds: [...suggerees].filter((id) => refait.pieceIds.includes(id)) };
}

/** Le pool de la valise : le dressing, plus les suggestions de capsule qu'elle porte (cherchées dans `sources`). */
export function poolDeLaValise(dressing: Item[], suggestionIds: readonly number[] | undefined, sources: Item[]): Item[] {
  if (!suggestionIds?.length) return dressing;
  const deja = new Set(dressing.map((i) => i.id));
  const voulues = new Set(suggestionIds);
  const extra = new Map<number, Item>();
  for (const i of sources) if (voulues.has(i.id) && !deja.has(i.id) && !extra.has(i.id)) extra.set(i.id, i);
  return [...dressing, ...extra.values()];
}

/** Nom court d'une catégorie, pour « Ajouter : veste, chaussures ». */
export const nomCategorie = (c: CategoryKey) => CATEGORIE_COURTE[c];

// ── Le minimum pour préparer une valise (27/09/2026) ─────────────────────

/**
 * POUR PRÉPARER UNE VALISE, IL FAUT DE QUOI REMPLIR LA PLUS PETITE (demandé
 * le 27/09/2026) : autant de pièces que la capacité d'une valise S, et la
 * base d'une tenue — un haut et un bas (ou une robe, une combinaison), et
 * des chaussures. En dessous, la valise ne pourrait qu'être à moitié vide :
 * l'écran le dit et mène à l'ajout, plutôt que de composer quand même.
 */
export const MINIMUM_PIECES_VALISE = piecesTypiques("S");

export interface PretPourValise {
  pret: boolean;
  /** Pièces qui manquent pour atteindre la capacité d'une valise S. */
  manquePieces: number;
  /** La base d'une tenue qui manque au dressing (règle d'isCompleteOutfit). */
  manqueBase: ("haut" | "bas" | "chaussures")[];
}

export function pretPourUneValise(dressing: Item[]): PretPourValise {
  const manquePieces = Math.max(0, MINIMUM_PIECES_VALISE - dressing.length);
  const manqueBase = categoriesManquantes(dressing);
  return { pret: manquePieces === 0 && manqueBase.length === 0, manquePieces, manqueBase };
}

/**
 * LA CAPSULE DU SÉJOUR (22/10/2026, demandé : « lorsque tu identifies que la température est élevée il faut que tu en tiennes compte et
 * que tu pioches dans les bonnes capsules »). La valise se complétait avec la capsule de la tenue du jour, bâtie sur la météo d'AUJOURD'HUI
 * chez soi : une plage à 30° préparée un jour d'automne à 14° recevait des pièces d'automne. Désormais une capsule par saison que les
 * situations du séjour appellent — la saison de leur météo, bornée par le calendrier sous la vraie chaleur (saisonCapsuleDuJour, la règle
 * de la tenue du jour) —, réunies sans doublon. Le moteur trie ensuite chaque situation selon sa propre météo, comme avant.
 */
export function capsuleDuSejour(
  situations: readonly SituationValise[],
  construire: (meteo: Weather, saison: CapsuleSeason) => Item[]
): Item[] {
  const parSaison = new Map<CapsuleSeason, Weather>();
  for (const s of situations) {
    const jour = s.jours[0];
    if (!jour) continue;
    const saison = saisonCapsuleDuJour(s.meteo.temp, saisonCalendairePour(dateDe(jour)));
    const deja = parSaison.get(saison);
    // Pour une même saison, la situation la plus chaude décide de la météo de référence : c'est elle que la capsule doit pouvoir habiller.
    if (!deja || s.meteo.temp > deja.temp) parSaison.set(saison, s.meteo);
  }
  const vues = new Set<number>();
  const out: Item[] = [];
  for (const [saison, meteo] of parSaison) {
    for (const it of construire(meteo, saison)) {
      if (vues.has(it.id)) continue;
      vues.add(it.id);
      out.push(it);
    }
  }
  return out;
}

// ── La composition variée (11/11/2026) ────────────────────────────────────

/*
 * UNE VALISE CONSTRUITE SUR TOUT LE SÉJOUR (11/11/2026, validé par la propriétaire : « une valise réellement adaptée au voyage, variée et
 * cohérente, pas simplement une sélection de vêtements disponibles dans le dressing »). Signalé : la même combinaison noire dans 7 looks
 * sur 9 d'une valise M, et des pièces du dressing retenues alors qu'elles convenaient mal.
 *
 * Deux leviers, mesurés seuls puis ensemble (scripts/valise-variete.audit.ts) AVANT toute bascule de l'écran — la production appelle
 * toujours composerValise puis completerAvecCapsule :
 *
 *   · `variete` (A). Les tenues sont choisies pour l'ensemble du séjour, journée après journée, en comptant ce qui a déjà été retenu :
 *     une pièce principale (bas, jupe, robe, combinaison) qui revient coûte cher, un haut un peu moins, les chaussures, sacs et
 *     accessoires presque rien (POIDS_REPETITION, demandé : « les chaussures, sacs et accessoires peuvent être réutilisés plus
 *     fréquemment »). La capacité du bagage sert d'abord à de NOUVELLES tenues : un M laisse donc plus de variété qu'un S.
 *   · `adaptation` (B). Les tenues sont tirées dans le dressing ET dans la capsule du séjour. Pour une activité, une tenue n'est retenue
 *     que si elle est adaptée — ni occasion relâchée par le moteur (`elargie`), ni formalité descendue sous celle de l'occasion
 *     (`palierBaisse`) ; la météo et l'activité sont déjà des règles dures du moteur et des pools de la valise. Une tenue du dressing
 *     n'est donc jamais retenue « parce qu'elle existe ». À adaptation égale, le dressing passe devant : une pièce de capsule nouvelle
 *     coûte COUT_PIECE_CAPSULE.
 *
 * Les seuils (poids, coût d'une pièce de capsule) sont un ARBITRAGE ÉDITORIAL à confirmer sur la mesure.
 */
/** Une situation du trajet (aller, retour) : celle du programme qui sert la sous-occasion « Voyage / trajet ». */
export const estSituationTrajet = (s: Pick<SituationValise, "sousIds">): boolean => s.sousIds?.includes("trajet") === true;

/**
 * LA TENUE DU TRAJET NE COMPTE PAS DANS LA CAPACITÉ (16/11/2026, arbitré par la propriétaire : « Non » à « on continue de la compter ? »).
 * On la porte sur soi pendant le voyage : elle n'est pas dans le bagage. Avant, elle comptait (« l'app ne sait pas ce qui est porté »).
 *
 * Ce qui est retiré du volume : le look d'un trajet, une fois (un exemplaire de chaque pièce ; les quantités en plus restent comptées).
 * Avec deux looks de trajet différents (aller, retour), le bagage doit contenir l'autre à chaque trajet : seul le PLUS LÉGER des deux est
 * retiré. Un look est « de trajet » dès qu'il répond à une situation de trajet ; s'il y en a plusieurs, le plus léger est retenu — jamais
 * plus que ce qui est réellement porté. Sans trajet au programme : 0, comme avant. Pure.
 */
export function volumePorteAuTrajet(
  looks: readonly { ids: readonly number[]; situations: Iterable<number> }[],
  situations: readonly Pick<SituationValise, "sousIds">[],
  unites: (id: number) => number
): number {
  const trajets = new Set(situations.flatMap((s, i) => (estSituationTrajet(s) ? [i] : [])));
  if (!trajets.size) return 0;
  const volumes = looks
    .filter((l) => [...l.situations].some((i) => trajets.has(i)))
    .map((l) => [...new Set(l.ids)].reduce((t, id) => t + unites(id), 0));
  return volumes.length ? Math.min(...volumes) : 0;
}

export interface LeviersValise {
  /**
   * La tenue du trajet hors de la capacité (16/11/2026, volumePorteAuTrajet). Absent : le comportement d'avant, où elle comptait — le
   * levier de mesure. La production le passe à true.
   */
  trajetHorsCapacite?: boolean;
  variete?: boolean;
  adaptation?: boolean;
  /**
   * Un PLAFOND de sorties par pièce principale (11/11/2026, validé : « la limitation des répétitions doit concerner prioritairement les
   * pièces principales ») : plafondPrincipale(n) créneaux au plus pour un même bas, une même robe ou combinaison, tant qu'une autre
   * tenue tient dans le bagage — la capsule propose alors une pièce de plus. Sans autre tenue possible, le plafond cède.
   */
  plafond?: boolean;
  /**
   * DES TENUES COMPLÈTES SEULEMENT (12/11/2026, signalé sur une valise « Polynesia » : les deux trajets sans tenue). Le moteur ajoute à
   * certaines tenues des pièces réservées à la valise (chaussures de randonnée, maillot) ; une tenue tirée sur un pool qui ne les a pas
   * (le dressing seul) les perdait, et gardait « robe + sac à dos » sans chaussures. La moins encombrante, elle était retenue, puis
   * l'écran la masquait (un look de valise a des chaussures et un sac) : ses créneaux restaient vides. Avec ce levier, une tenue qui perd
   * ses chaussures ou son sac en quittant les pièces hors du pool n'est pas candidate. Mesuré par scripts/valise-complets.audit.ts.
   */
  complets?: boolean;
}

const CATEGORIES_PRINCIPALES: readonly CategoryKey[] = ["pantalon", "jean", "jupe", "short", "robe", "combinaison"];
/** Un même bas, une même robe ou combinaison : au plus un créneau sur quatre du séjour, et deux au moins. ARBITRAGE ÉDITORIAL. */
export const plafondPrincipale = (creneaux: number): number => Math.max(2, Math.ceil(creneaux / 4));

/** Ce que coûte une pièce déjà retenue qui revient, par catégorie : les pièces principales d'abord, les hauts ensuite. */
export const POIDS_REPETITION: Partial<Record<CategoryKey, number>> = {
  pantalon: 3,
  jean: 3,
  jupe: 3,
  short: 3,
  robe: 3,
  combinaison: 3,
  haut: 1.5,
  pull: 1.5,
  veste: 0.5,
  manteau: 0.25,
};
/** Une pièce de capsule nouvelle dans la valise : plus chère qu'un bas du dressing porté une seconde fois, moins qu'une troisième. */
export const COUT_PIECE_CAPSULE = 4;
/**
 * Une paire de chaussures, un sac ou un accessoire de PLUS dans la valise (mesuré, exécution n° 20 : la place d'une valise S ou M partait
 * en chaussures et en sacs nouveaux, la variété des bas progressait peu). Ils se réutilisent volontiers (demandé) : en ajouter coûte,
 * pour que la place aille d'abord aux pièces principales et aux hauts.
 */
export const COUT_ACCESSOIRE_NOUVEAU: Partial<Record<CategoryKey, number>> = { chaussures: 2, sac: 1.5, accessoire: 1, bijou: 1 };

interface CandidatVarie extends Candidat {
  /** Les situations auxquelles ce look répond sans relâche du moteur (ni occasion relâchée, ni formalité descendue). */
  adapteA: Set<number>;
}

function tirerAvecAdaptation(pool: Item[], situations: SituationValise[], generer: Generateur, tirages: number, dans: Map<string, CandidatVarie>, complets = false): void {
  situations.forEach((s, i) => {
    for (let n = 0; n < tirages; n++) {
      const t = generer(pool, s);
      if (!t) continue;
      const ids = [...new Set(t.ids)].filter((id) => pool.some((p) => p.id === id)).sort((a, b) => a - b);
      if (!ids.length) continue;
      // Levier `complets` : une tenue réduite aux pièces du pool doit garder ses chaussures et son sac (lookAChaussuresEtSac).
      if (complets && !lookAChaussuresEtSac(ids, pool, estContexteMaison(s.occasion))) continue;
      const cle = clePrincipale(ids, pool) || ids.join(",");
      const c = dans.get(cle) ?? { cle, ids, situations: new Set<number>(), elargie: true, adapteA: new Set<number>() };
      c.situations.add(i);
      c.elargie = c.elargie && t.elargie;
      if (!t.elargie && !t.palierBaisse) c.adapteA.add(i);
      dans.set(cle, c);
    }
  });
}

export interface ValiseVariee extends ResultatValise {
  /** Les pièces de la capsule retenues : des suggestions à acheter, jamais des pièces possédées. */
  suggestionIds: number[];
}

export function composerValiseVariee(
  dressing: Item[],
  capsule: Item[],
  situations: SituationValise[],
  capacite: number,
  generer: Generateur,
  leviers: LeviersValise,
  tirages = TIRAGES_PAR_SITUATION,
  /**
   * La cible de volume du bagage (cibleDeVolume, 11/11/2026, vu en rendu réel : une valise M remplie à 65 % pour 7 jours, que la chaîne
   * d'avant complétait jusqu'à sa cible). Sous la cible, de NOUVELLES tenues entrent, les moins répétitives d'abord (demandé : « la
   * capacité disponible doit être utilisée en priorité pour proposer de nouveaux looks plutôt que des variantes très similaires »).
   */
  cible?: number
): ValiseVariee {
  const possede = new Set(dressing.map((i) => i.id));
  const tous = new Map<number, Item>([...capsule, ...dressing].map((i) => [i.id, i]));
  const candidats = new Map<string, CandidatVarie>();
  tirerAvecAdaptation(dressing, situations, generer, tirages, candidats, leviers.complets);
  if (leviers.adaptation) {
    // La capsule du séjour, mêlée au dressing : le moteur compose librement entre les deux ; puis, occasion par occasion, le pool habituel
    // de l'app (la capsule complète les catégories où le dressing n'a rien d'adapté).
    tirerAvecAdaptation([...tous.values()], situations, generer, tirages, candidats, leviers.complets);
    situations.forEach((s, i) => {
      const pool = composeWardrobePool(dressing, capsule, TOUTES_CATEGORIES, { completerPourOccasion: s.occasion });
      const local = new Map<string, CandidatVarie>();
      tirerAvecAdaptation(pool, [s], generer, tirages, local, leviers.complets);
      for (const c of local.values()) {
        const d = candidats.get(c.cle) ?? { ...c, situations: new Set<number>(), adapteA: new Set<number>() };
        d.situations.add(i);
        if (c.adapteA.size) d.adapteA.add(i);
        d.elargie = d.elargie && c.elargie;
        candidats.set(c.cle, d);
      }
    });
  } else {
    // Sans le levier B, la capsule ne sert qu'aux situations que le dressing ne couvre pas du tout (le principe d'origine).
    const sansLook = situations.map((_, i) => i).filter((i) => ![...candidats.values()].some((c) => c.situations.has(i)));
    for (const i of sansLook) {
      const pool = composeWardrobePool(dressing, capsule, TOUTES_CATEGORIES, { completerPourOccasion: situations[i].occasion });
      const local = new Map<string, CandidatVarie>();
      tirerAvecAdaptation(pool, [situations[i]], generer, tirages, local, leviers.complets);
      for (const c of local.values()) {
        const d = candidats.get(c.cle) ?? { ...c, situations: new Set<number>(), adapteA: new Set<number>() };
        d.situations.add(i);
        if (c.adapteA.size) d.adapteA.add(i);
        candidats.set(c.cle, d);
      }
    }
  }
  const liste = [...candidats.values()];
  const volume = (ids: Iterable<number>) => [...ids].reduce((t, id) => t + unitesDe(tous.get(id)?.cat ?? "haut"), 0);
  const sac = new Set<number>();
  const usages = new Map<number, number>();
  const usagesLook = new Map<string, number>();
  const retenus = new Map<string, CandidatVarie>();
  /** Les situations auxquelles chaque look retenu a été attribué : le planning doit pouvoir l'y placer, adapté ou retenu à défaut. */
  const attribues = new Map<string, Set<number>>();

  // Les créneaux du séjour : un par jour de chaque situation, servis TOUR À TOUR (11/11/2026, mesuré : servie d'un bloc, la première
  // situation remplissait la valise de looks nouveaux et laissait les suivantes sans aucun look). Chaque situation reçoit d'abord son
  // premier look, puis chacune son deuxième, etc. ; dans un tour, les plus rares d'abord (un événement, un trajet), à rareté égale
  // l'ordre des situations.
  const options = (i: number) => {
    const servent = liste.filter((c) => c.situations.has(i));
    const adaptees = servent.filter((c) => c.adapteA.has(i));
    return leviers.adaptation && adaptees.length ? adaptees : servent;
  };
  // Les tenues d'une situation qui TIENNENT dans le bagage : les adaptées d'abord ; à défaut d'une adaptée qui tienne, les autres
  // (mesuré, exécution n° 18 : une valise S restreinte aux seules adaptées perdait un créneau sur cinq, faute de place).
  // La tenue portée au trajet (16/11/2026, volumePorteAuTrajet) : retirée du volume une fois un look de trajet attribué. Pour un créneau
  // de trajet, le look candidat compte déjà : s'il est plus léger que celui d'un autre trajet, c'est lui qui est retiré, et ce qui est
  // déjà dans le sac doit encore tenir.
  const trajets = new Set(situations.flatMap((s, i) => (estSituationTrajet(s) ? [i] : [])));
  const porte = (candidat?: { ids: number[]; i: number }): number => {
    if (!leviers.trajetHorsCapacite || !trajets.size) return 0;
    const looksTrajet = [...attribues.entries()]
      .filter(([, sit]) => [...sit].some((i) => trajets.has(i)))
      .map(([cle]) => ({ ids: retenus.get(cle)?.ids ?? [], situations: [...trajets] }));
    if (candidat && trajets.has(candidat.i)) looksTrajet.push({ ids: candidat.ids, situations: [...trajets] });
    return volumePorteAuTrajet(looksTrajet, situations, (id) => unitesDe(tous.get(id)?.cat ?? "haut"));
  };
  const tenables = (i: number) => {
    const tient = (c: CandidatVarie) => volume(sac) + volume(c.ids.filter((id) => !sac.has(id))) - porte({ ids: c.ids, i }) <= capacite;
    const d = options(i).filter(tient);
    return d.length ? d : liste.filter((c) => c.situations.has(i) && tient(c));
  };
  const ordre = situations
    .map((s, i) => ({ i, n: s.jours.length, choix: options(i).length }))
    .sort((a, b) => a.n - b.n || a.choix - b.choix || a.i - b.i);
  const tours = Math.max(0, ...ordre.map((o) => o.n));
  const creneaux = Array.from({ length: tours }, (_, k) => ordre.filter((o) => o.n > k).map((o) => o.i)).flat();
  const plafond = plafondPrincipale(creneaux.length);
  const depasse = (c: CandidatVarie) =>
    c.ids.some((id) => CATEGORIES_PRINCIPALES.includes(tous.get(id)?.cat ?? "haut") && (usages.get(id) ?? 0) >= plafond);

  const servies = new Set<number>();
  for (const i of creneaux) {
    // Le premier look d'une situation se choisit au moindre volume (mesuré, exécution n° 15 : choisi pour sa variété, il prenait la
    // place des situations suivantes et une valise S perdait des créneaux). La variété ne joue qu'à partir du deuxième.
    const premier = !servies.has(i);
    servies.add(i);
    let meilleur: CandidatVarie | null = null;
    let cout = Infinity;
    const tiennent = tenables(i);
    const sousPlafond = leviers.plafond ? tiennent.filter((c) => !depasse(c)) : tiennent;
    for (const c of sousPlafond.length ? sousPlafond : tiennent) {
      const nouveaux = c.ids.filter((id) => !sac.has(id));
      const deCapsule = nouveaux.filter((id) => !possede.has(id)).length;
      const k = leviers.variete && !premier
        ? c.ids.reduce((t, id) => t + (POIDS_REPETITION[tous.get(id)?.cat ?? "accessoire"] ?? 0) * (usages.get(id) ?? 0), 0) +
          4 * (usagesLook.get(c.cle) ?? 0) +
          0.25 * volume(nouveaux) +
          nouveaux.reduce((t, id) => t + (COUT_ACCESSOIRE_NOUVEAU[tous.get(id)?.cat ?? "haut"] ?? 0), 0) +
          COUT_PIECE_CAPSULE * deCapsule
        : // Sans le levier A : la valise la plus légère (le principe d'origine), un look déjà retenu revient sans rien coûter.
          volume(nouveaux) + COUT_PIECE_CAPSULE * deCapsule;
      if (k < cout) {
        meilleur = c;
        cout = k;
      }
    }
    if (!meilleur) continue;
    meilleur.ids.forEach((id) => {
      sac.add(id);
      usages.set(id, (usages.get(id) ?? 0) + 1);
    });
    usagesLook.set(meilleur.cle, (usagesLook.get(meilleur.cle) ?? 0) + 1);
    retenus.set(meilleur.cle, meilleur);
    attribues.set(meilleur.cle, (attribues.get(meilleur.cle) ?? new Set<number>()).add(i));
  }

  // Sous la cible de volume : des tenues que la valise n'a pas encore, dans la capacité, adaptées d'abord, la moins répétitive d'abord.
  if (cible != null && leviers.variete) {
    for (;;) {
      if (volume(sac) - porte() >= Math.min(cible, capacite)) break;
      let meilleur: CandidatVarie | null = null;
      let cout = Infinity;
      for (const c of liste) {
        if (retenus.has(c.cle)) continue;
        const nouveaux = c.ids.filter((id) => !sac.has(id));
        if (!nouveaux.length || volume(sac) + volume(nouveaux) - porte() > capacite) continue;
        if (leviers.adaptation && c.adapteA.size === 0) continue;
        const k =
          c.ids.reduce((t, id) => t + (POIDS_REPETITION[tous.get(id)?.cat ?? "accessoire"] ?? 0) * (usages.get(id) ?? 0), 0) +
          nouveaux.reduce((t, id) => t + (COUT_ACCESSOIRE_NOUVEAU[tous.get(id)?.cat ?? "haut"] ?? 0), 0) +
          COUT_PIECE_CAPSULE * nouveaux.filter((id) => !possede.has(id)).length;
        if (k < cout) {
          meilleur = c;
          cout = k;
        }
      }
      if (!meilleur) break;
      for (const id of meilleur.ids) {
        sac.add(id);
        usages.set(id, (usages.get(id) ?? 0) + 1);
      }
      retenus.set(meilleur.cle, meilleur);
    }
  }

  // Une situation restée sans look (aucune tenue tirée ne tenait) : de nouveaux tirages du moteur sur les seules pièces de la valise,
  // comme le fait looksDeLaValise — la référence couvrait ainsi des créneaux que la composition variée laissait vides (mesuré, n° 19).
  const servie = (i: number) => [...attribues.values()].some((e) => e.has(i));
  const restantes = situations.map((_, i) => i).filter((i) => !servie(i));
  if (restantes.length) {
    const poolSac = [...sac].map((id) => tous.get(id)).filter((p): p is Item => !!p);
    for (const i of restantes) {
      const local = new Map<string, CandidatVarie>();
      tirerAvecAdaptation(poolSac, [situations[i]], generer, tirages, local, leviers.complets);
      const t = [...local.values()].sort((a, b) => b.adapteA.size - a.adapteA.size)[0];
      if (!t) continue;
      const c: CandidatVarie = { ...t, situations: new Set([i]), adapteA: t.adapteA.size ? new Set([i]) : new Set<number>() };
      const deja = retenus.get(c.cle);
      if (deja) {
        deja.situations.add(i);
        if (c.adapteA.size) deja.adapteA.add(i);
      } else retenus.set(c.cle, c);
      attribues.set(c.cle, (attribues.get(c.cle) ?? new Set<number>()).add(i));
    }
  }

  const looks: LookValise[] = [...retenus.values()]
    .map((c) => ({
      ids: c.ids,
      // Avec le levier B, un look répond aux situations où il est adapté et à celles où il a été retenu à défaut ; sans lui, à toutes
      // celles où le moteur l'a tiré.
      situations: [...(leviers.adaptation ? new Set([...c.adapteA, ...(attribues.get(c.cle) ?? [])]) : c.situations)].sort((a, b) => a - b),
      elargie: leviers.adaptation ? c.adapteA.size === 0 : c.elargie,
    }))
    .sort((a, b) => a.situations[0] - b.situations[0] || Number(a.elargie) - Number(b.elargie));
  const couvertes = new Set(looks.flatMap((l) => l.situations));
  const pieceIds = [...sac];
  return {
    pieceIds,
    looks,
    situationsSansLook: situations.map((_, i) => i).filter((i) => !couvertes.has(i)),
    suggestionIds: pieceIds.filter((id) => !possede.has(id)),
  };
}
