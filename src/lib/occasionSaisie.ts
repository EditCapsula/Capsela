import type { Humeur } from "./humeur";
import type { DateContext, OccasionKey, WorkMode } from "./types";

/*
 * L'OCCASION SAISIE LIBREMENT DANS PLANIFIER (22/11/2026, demandé : « qu'un utilisateur puisse saisir librement son occasion dans une
 * barre de recherche et qu'en fonction de l'occasion on lui pousse une tenue » ; arbitré : la barre EN PLUS, au-dessus des tuiles).
 *
 * Le moteur ne lit pas de texte : il compose pour une OCCASION de la liste. La saisie est donc traduite en une occasion (et, quand le
 * texte le dit, son sous-choix : Entretien, Télétravail, le type de date), puis tout continue comme avec une tuile — c'est le même
 * moteur, avec les pièces du dressing et de la capsule, qui compose la tenue au bout du parcours.
 *
 * D'abord cette lecture LOCALE, par mots-clés (immédiate, hors ligne, en démo, sans coût) ; seulement si elle ne reconnaît rien, la
 * lecture IA déjà en place pour les événements de valise (lireNomEvenement, fonction `lire-evenement`). Ni l'une ni l'autre : aucune
 * occasion n'est inventée, l'écran invite à choisir la plus proche.
 *
 * L'ORDRE DE LA TABLE DÉCIDE : la règle la plus spécifique d'abord (« dîner d'affaires » est du travail avant d'être un dîner,
 * « anniversaire de mariage » un rendez-vous avant d'être un mariage). ARBITRAGE ÉDITORIAL, à ajuster sur les saisies réelles. Les
 * obsèques n'y sont pas, volontairement : aucune des occasions ne leur convient sans nuance, la lecture IA ou le choix d'une tuile
 * décident.
 */

export interface OccasionComprise {
  occasion: OccasionKey;
  /** Le sous-choix quand le texte le dit (Entretien, Télétravail ; le type de date) ; sinon celui par défaut de l'écran. */
  sousChoix?: WorkMode | DateContext;
  /** La nuance que le texte donne (« habillé », « décontracté »…) : l'envie de Planifier (sous les tuiles), préremplie. */
  humeur?: Humeur;
  /** Le type de lieu quand le texte le dit (« rooftop ») et que l'occasion le propose. */
  typeLieu?: string;
}

/*
 * LES NUANCES (22/11/2026, demandé : « la barre de recherche doit être plus intelligente », arbitré : « mieux comprendre » — lire
 * habillé, décontracté… pour régler le niveau d'habillement). Elles préremplissent l'envie de Planifier (humeur.ts), que le moteur
 * lit déjà ; la personne la voit et la change. Seuls des mots du texte — l'allure dite, ou le cadre (campagne, plage) depuis le
 * 23/11/2026 : aucune nuance n'est déduite de l'occasion seule.
 */
// La famille, celle d'alliance d'abord, et les mots d'une première rencontre (23/11/2026) : sur un texte normalisé (normaliser).
const FAMILLE = String.raw`\b(belle famille|belles familles|belle mere|belles meres|beau pere|beaux peres|beaux parents|belle soeur|belles soeurs|beau frere|beaux freres|parents|famille|grands parents)\b`;
const RENCONTRE = String.raw`\b(rencontre|rencontrer|rencontres|presente|presenter|presentation|presentations|premiere fois|faire connaissance)\b`;
// Les « parents d'élèves » ne sont pas une famille à rencontrer : une réunion de présentation reste du travail, sans nuance.
const sansParentsDEleves = (t: string): string => t.replace(/\bparents d eleves?\b/g, "");
const estRencontreFamille = (t: string): boolean => new RegExp(RENCONTRE).test(t) && new RegExp(FAMILLE).test(sansParentsDEleves(t));

const NUANCES: readonly { mots: RegExp; humeur: Humeur }[] = [
  { mots: /\b(habille|habillee|chic|elegant|elegante|classe|soignee?|tenue correcte|dress code|black tie|smart)\b/, humeur: "elegant" },
  { mots: /\b(glamour|sexy|feminine?)\b/, humeur: "feminin" },
  { mots: /\b(decontracte|decontractee|casual|cool|relax|detendu|simple)\b/, humeur: "decontracte" },
  { mots: /\b(confortable|confort|a l aise|marcher beaucoup|debout toute la journee)\b/, humeur: "confortable" },
  { mots: /\b(leger|legere|chaleur|canicule|il fera chaud|en plein soleil)\b/, humeur: "leger" },
  // LA PREMIÈRE RENCONTRE DE LA BELLE-FAMILLE (23/11/2026, capture « Rencontre belle-mère » non reconnue ; arbitré : Quotidien ou
  // Soirée, nuance Élégant — une tenue soignée, pas de cérémonie). Après les mots explicites : « rencontre décontractée avec ses
  // beaux-parents » reste Décontracté. Seulement la RENCONTRE : un déjeuner chez sa belle-mère ne reçoit aucune nuance. ARBITRAGE ÉDITORIAL.
  { mots: new RegExp(`${RENCONTRE}.*${FAMILLE}|${FAMILLE}.*${RENCONTRE}`), humeur: "elegant" },
  // LE CADRE (23/11/2026, demandé : « mariage à la campagne » doit donner Cérémonie et Décontracté). Après les mots explicites : « un
  // mariage chic à la campagne » reste Plus habillé. Le cadre dit l'allure d'un événement, pas l'occasion seule. ARBITRAGE ÉDITORIAL.
  { mots: /\b(campagne|champetre|jardin|plein air|en exterieur|guinguette|boheme|grange|ferme|domaine|garden party)\b/, humeur: "decontracte" },
  { mots: /\b(plage|bord de mer|pieds dans le sable|piscine)\b/, humeur: "leger" },
];

/** La nuance et le lieu que le texte dit explicitement, sans l'occasion. */
export function lireNuances(texte: string): Pick<OccasionComprise, "humeur" | "typeLieu"> {
  const t = normaliser(texte);
  const humeur = NUANCES.find((n) => n.mots.test(sansParentsDEleves(t)))?.humeur;
  const typeLieu = /\b(rooftop|roof top|bar)\b/.test(t) ? "Bar / Rooftop" : undefined;
  return { ...(humeur ? { humeur } : {}), ...(typeLieu ? { typeLieu } : {}) };
}

/** Minuscules, sans accents ni ponctuation : « Dîner d'affaires ! » → « diner d affaires ». */
export function normaliser(texte: string): string {
  return texte
    .toLowerCase()
    // Les ligatures ne se décomposent pas (« belle-sœur » donnait « belle s ur », 23/11/2026).
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

type Regle = { mots: RegExp; occasion: OccasionKey; sousChoix?: (t: string) => WorkMode | DateContext | undefined };

const contexteDate = (t: string): DateContext | undefined =>
  /\b(verre|bar|apero)\b/.test(t) ? "Verre" : /\b(cinema|balade|promenade|expo|musee)\b/.test(t) ? "Cinéma / balade" : /\b(restaurant|resto|diner|dejeuner)\b/.test(t) ? "Restaurant / date romantique" : undefined;

const REGLES: readonly Regle[] = [
  { mots: /\banniversaire de mariage\b|\bsaint valentin\b|\b(rendez vous|rdv|diner|soiree) (amoureux|romantique|galant)\b|\bpremier rendez vous\b|\btete a tete\b|\ben amoureux\b|\bdate\b/, occasion: "date", sousChoix: contexteDate },
  { mots: /\b(mariage|bapteme|ceremonie|gala|communion|fiancailles|remise (de|des) diplomes?|bar mitzvah|bat mitzvah)\b/, occasion: "evenement_perso" },
  { mots: /\bentretien\b/, occasion: "travail_formel", sousChoix: () => "Entretien" },
  { mots: /\bteletravail\b|\btravail (a|de) la maison\b/, occasion: "travail_formel", sousChoix: () => "Télétravail" },
  { mots: /\b(reunion|bureau|travail|boulot|conference|seminaire|salon professionnel|rendez vous client|rdv client|client|presentation|affaires|business|pro)\b/, occasion: "travail_formel", sousChoix: () => "Présentiel" },
  { mots: /\b(sport|salle de sport|gym|yoga|pilates|running|footing|jogging|course a pied|randonnee|rando|trek|velo|ski|fitness|crossfit|tennis|padel|natation|escalade|danse)\b/, occasion: "sport" },
  { mots: /\b(voyage|avion|train|aeroport|gare|trajet|road trip|vol|deplacement)\b/, occasion: "voyage" },
  { mots: /\b(cocooning|maison|canape|pyjama|spa|journee tranquille|chez moi)\b/, occasion: "cocooning" },
  { mots: /\b(soiree|anniversaire|fete|pot|reveillon|cremaillere|rooftop|afterwork|after work|bar|club|boite|concert|diner|restaurant|resto|apero|aperitif|cocktail|vernissage|theatre|opera|spectacle|festival)\b/, occasion: "soiree" },
  // La messe (07/12/2026) : une tenue soignée du quotidien ; « messe de mariage » reste un événement (règle plus haut).
  { mots: /\b(messe|culte|office religieux)\b/, occasion: "quotidien" },
  { mots: /\b(courses|marche|brunch|pique nique|picnic|ecole|balade|promenade|parc|shopping|musee|expo|exposition|dejeuner|famille|week end|journee libre|cafe)\b/, occasion: "quotidien" },
];

/** L'occasion lue localement dans la saisie, ou null (rien de reconnu : la lecture IA prend le relais). */
export function lireOccasionLocale(texte: string): OccasionComprise | null {
  const t = normaliser(texte);
  if (!t) return null;
  // Une rencontre de la famille ne se tranche pas (23/11/2026) : « présentation à mes beaux-parents » n'est pas du travail. Les pistes
  // (Quotidien, Soirée) et la lecture IA proposent, la personne choisit.
  if (estRencontreFamille(t)) return null;
  for (const r of REGLES) {
    if (!r.mots.test(t)) continue;
    const sousChoix = r.sousChoix?.(t);
    const nuances = lireNuances(texte);
    // Le type de lieu ne vaut que pour la Soirée (le seul qui en propose, PlanifierScreen) : un « bar » ailleurs n'en dit rien.
    if (nuances.typeLieu && r.occasion !== "soiree") delete nuances.typeLieu;
    return { occasion: r.occasion, ...(sousChoix ? { sousChoix } : {}), ...nuances };
  }
  return null;
}

/*
 * LES PISTES LOCALES (22/11/2026, demandé : « que le moteur fasse des recommandations d'occasions selon ce qui est saisi », capture
 * « Signature notaire » non reconnue). Des mots qui ne suffisent pas à TRANCHER mais orientent : ils proposent deux occasions, la plus
 * probable d'abord, que la personne choisit. Complètent les pistes de la lecture IA, ou les remplacent sans elle (démo, hors ligne).
 * Les obsèques n'y sont pas non plus (cf. plus haut). ARBITRAGE ÉDITORIAL.
 */
const INDICES: readonly { mots: RegExp; pistes: OccasionKey[] }[] = [
  { mots: /\b(notaire|banque|banquier|avocat|signature|mairie|administratif|prefecture|comptable|assurance|etat des lieux|agence immobiliere|visite d appartement)\b/, pistes: ["travail_formel", "quotidien"] },
  { mots: /\b(medecin|docteur|dentiste|kine|rendez vous|rdv|coiffeur)\b/, pistes: ["quotidien", "travail_formel"] },
  // La belle-famille (23/11/2026, arbitré : Quotidien ou Soirée, Quotidien d'abord — la rencontre a le plus souvent lieu de jour).
  { mots: /\b(belle famille|belles familles|belle mere|belles meres|beau pere|beaux peres|beaux parents|belle soeur|belles soeurs|beau frere|beaux freres)\b/, pistes: ["quotidien", "soiree"] },
  { mots: /\b(famille|parents|grands parents|repas|repas du dimanche|invitation|invites|noel|nouvel an)\b/, pistes: ["soiree", "quotidien"] },
];

/** Les occasions que le texte suggère sans les dire (au plus trois, sans doublon), ou une liste vide. */
export function pistesLocales(texte: string): OccasionKey[] {
  const t = normaliser(texte);
  const out: OccasionKey[] = [];
  for (const i of INDICES) if (i.mots.test(t)) for (const o of i.pistes) if (!out.includes(o)) out.push(o);
  return out.slice(0, 3);
}

/*
 * LES EXEMPLES (22/11/2026, arbitré : « suggestions en tapant » et « exemples cliquables »). Une liste d'intitulés courants, chacun avec
 * l'occasion qu'il désigne (et son sous-choix, sa nuance) : sous la barre vide, quelques-uns à toucher ; en tapant, ceux dont un mot
 * commence comme la saisie. Toucher un exemple vaut une lecture sûre — c'est la liste qui le dit, pas une déduction.
 */
export interface ExempleOccasion extends OccasionComprise {
  libelle: string;
  /** Avec son article, pour le titre du résultat : « Ta tenue pour ton entretien d'embauche est prête » (23/11/2026, demandé). */
  titre: string;
  /**
   * LES MOTS QUI L'ÉVOQUENT (07/12/2026, demandé : « afficher des suggestions d'événements lorsqu'une personne saisit dans le champ »,
   * capture « Église » sans suggestion). Un lieu, une personne, un moment (« église », « témoin », « aéroport ») fait proposer
   * l'événement, en plus de son intitulé. Écrits sans accent ni majuscule (comparés après normaliser). ARBITRAGE ÉDITORIAL : la liste
   * propose, elle ne tranche pas — toucher la suggestion reste le choix de la personne.
   */
  cles?: readonly string[];
}
export const EXEMPLES_OCCASION: readonly ExempleOccasion[] = [
  // La messe (07/12/2026, demandé : « église » doit d'abord proposer « assister à la messe », la suggestion la plus proche). Une tenue
  // soignée du quotidien, pas une cérémonie : ARBITRAGE ÉDITORIAL proposé, à confirmer par la propriétaire.
  { libelle: "Assister à la messe", titre: "assister à la messe", occasion: "quotidien", humeur: "elegant", cles: ["eglise", "messe", "culte", "office"] },
  { libelle: "Mariage", titre: "le mariage", occasion: "evenement_perso", cles: ["mairie", "temoin", "noces", "union", "eglise"] },
  { libelle: "Baptême", titre: "le baptême", occasion: "evenement_perso", cles: ["parrain", "marraine", "eglise"] },
  { libelle: "Communion", titre: "la communion", occasion: "evenement_perso", cles: ["messe", "eglise"] },
  { libelle: "Fiançailles", titre: "les fiançailles", occasion: "evenement_perso", cles: ["bague", "demande"] },
  { libelle: "Gala", titre: "le gala", occasion: "evenement_perso", humeur: "elegant", cles: ["black tie", "smoking", "soiree habillee"] },
  { libelle: "Remise de diplôme", titre: "la remise de diplôme", occasion: "evenement_perso", cles: ["ecole", "universite", "fac", "graduation", "diplome"] },
  { libelle: "Entretien d'embauche", titre: "ton entretien d'embauche", occasion: "travail_formel", sousChoix: "Entretien", cles: ["emploi", "job", "recrutement", "candidature", "stage"] },
  { libelle: "Réunion", titre: "ta réunion", occasion: "travail_formel", sousChoix: "Présentiel", cles: ["equipe", "comite", "bureau"] },
  { libelle: "Rendez-vous client", titre: "ton rendez-vous client", occasion: "travail_formel", sousChoix: "Présentiel", cles: ["client"] },
  { libelle: "Présentation", titre: "ta présentation", occasion: "travail_formel", sousChoix: "Présentiel", cles: ["pitch", "oral", "soutenance"] },
  { libelle: "Séminaire", titre: "le séminaire", occasion: "travail_formel", sousChoix: "Présentiel", cles: ["conference", "formation"] },
  { libelle: "Dîner d'affaires", titre: "ton dîner d'affaires", occasion: "travail_formel", sousChoix: "Présentiel", cles: ["business", "client", "restaurant"] },
  { libelle: "Signature chez le notaire", titre: "la signature chez le notaire", occasion: "travail_formel", sousChoix: "Présentiel", cles: ["notaire", "achat", "appartement", "maison"] },
  { libelle: "Télétravail", titre: "ta journée de télétravail", occasion: "travail_formel", sousChoix: "Télétravail", cles: ["visio", "maison"] },
  { libelle: "Dîner romantique", titre: "ton dîner romantique", occasion: "date", sousChoix: "Restaurant / date romantique", cles: ["restaurant", "couple", "saint valentin"] },
  { libelle: "Verre en amoureux", titre: "ton verre en amoureux", occasion: "date", sousChoix: "Verre", cles: ["bar", "couple"] },
  { libelle: "Cinéma en amoureux", titre: "ta sortie cinéma en amoureux", occasion: "date", sousChoix: "Cinéma / balade", cles: ["film", "couple"] },
  { libelle: "Afterwork", titre: "l'afterwork", occasion: "soiree", cles: ["collegues", "apero", "bar"] },
  { libelle: "Anniversaire", titre: "l'anniversaire", occasion: "soiree", cles: ["fete", "gateau", "birthday"] },
  { libelle: "Soirée entre amis", titre: "ta soirée entre amis", occasion: "soiree", cles: ["amis", "fete"] },
  { libelle: "Verre en rooftop", titre: "ton verre en rooftop", occasion: "soiree", typeLieu: "Bar / Rooftop", cles: ["terrasse", "bar"] },
  { libelle: "Concert", titre: "le concert", occasion: "soiree", cles: ["festival", "musique", "spectacle"] },
  { libelle: "Dîner entre amis", titre: "ton dîner entre amis", occasion: "soiree", cles: ["amis", "restaurant"] },
  { libelle: "Pot de départ", titre: "le pot de départ", occasion: "soiree", cles: ["collegues", "retraite"] },
  { libelle: "Réveillon", titre: "le réveillon", occasion: "soiree", humeur: "elegant", cles: ["noel", "nouvel an", "saint sylvestre"] },
  { libelle: "Crémaillère", titre: "la crémaillère", occasion: "soiree", humeur: "decontracte", cles: ["emmenagement", "appartement"] },
  { libelle: "Brunch", titre: "ton brunch", occasion: "quotidien", cles: ["dimanche"] },
  { libelle: "Déjeuner en famille", titre: "ton déjeuner en famille", occasion: "quotidien", cles: ["famille", "parents", "dimanche"] },
  { libelle: "Shopping", titre: "ta journée shopping", occasion: "quotidien" },
  { libelle: "Balade", titre: "ta balade", occasion: "quotidien", humeur: "confortable", cles: ["parc", "promenade"] },
  { libelle: "Musée", titre: "ta visite au musée", occasion: "quotidien", cles: ["expo", "exposition"] },
  { libelle: "Pique-nique", titre: "ton pique-nique", occasion: "quotidien", humeur: "decontracte", cles: ["parc"] },
  { libelle: "Salle de sport", titre: "ta séance de sport", occasion: "sport", cles: ["gym", "fitness", "musculation"] },
  { libelle: "Yoga", titre: "ton cours de yoga", occasion: "sport", cles: ["pilates", "meditation"] },
  { libelle: "Randonnée", titre: "ta randonnée", occasion: "sport", cles: ["montagne", "rando", "trek"] },
  { libelle: "Footing", titre: "ton footing", occasion: "sport", cles: ["running", "course", "jogging"] },
  { libelle: "Voyage en train", titre: "ton voyage en train", occasion: "voyage", cles: ["gare", "tgv"] },
  { libelle: "Voyage en avion", titre: "ton voyage en avion", occasion: "voyage", cles: ["aeroport", "vol"] },
  { libelle: "Journée cocooning", titre: "ta journée cocooning", occasion: "cocooning", cles: ["maison", "canape"] },
];

/** Sous la barre vide : des intitulés variés, une occasion chacun. */
export const EXEMPLES_VEDETTES: readonly string[] = ["Mariage", "Entretien d'embauche", "Afterwork", "Dîner romantique", "Brunch"];

/**
 * Les exemples dont un mot commence comme chaque mot de la saisie (« diner aff » → Dîner d'affaires), au plus `max` ; puis ceux qu'un
 * mot associé évoque (« eglise » → Assister à la messe, Communion, Baptême, Mariage), après les intitulés, du plus proche au plus loin.
 */
export function exemplesPour(saisie: string, max = 4): ExempleOccasion[] {
  const mots = normaliser(saisie).split(" ").filter(Boolean);
  if (!mots.length || normaliser(saisie).length < 2) return [];
  const commencePar = (motsCible: string[]) => mots.every((m) => motsCible.some((x) => x.startsWith(m)));
  const parIntitule = EXEMPLES_OCCASION.filter((e) => commencePar(normaliser(e.libelle).split(" ")));
  // Le rang du mot associé trouvé : le premier mot d'un exemple est celui qui l'évoque le plus. « eglise » est le premier mot de la
  // messe, le dernier du mariage : la messe passe devant (07/12/2026, demandé : « il ne faut pas être trop éloigné »).
  const rang = (e: ExempleOccasion) =>
    (e.cles ?? []).findIndex((c) => commencePar(normaliser(c).split(" ")) || normaliser(c).startsWith(mots.join(" ")));
  const parCle = EXEMPLES_OCCASION.filter((e) => !parIntitule.includes(e) && rang(e) >= 0).sort((a, b) => rang(a) - rang(b));
  return [...parIntitule, ...parCle].slice(0, max);
}

/**
 * LE TEXTE DANS LE TITRE DU RÉSULTAT (23/11/2026, demandé : « mets les articles devant comme suggéré ») : un exemple de la liste, touché
 * ou écrit tel quel, prend son article (« ton entretien d'embauche », « l'afterwork ») ; un texte libre reste celui de la personne,
 * première lettre en minuscule et sans ponctuation finale — on ne réécrit pas ce qu'elle a écrit.
 */
export function titrePourSaisie(texte: string): string {
  const exemple = EXEMPLES_OCCASION.find((e) => normaliser(e.libelle) === normaliser(texte));
  if (exemple) return exemple.titre;
  const t = texte.trim().replace(/[.!\s]+$/, "");
  return t.charAt(0).toLowerCase() + t.slice(1);
}
