import type { AccessoireType, BijouType, CategoryKey, Coupe, IntensiteCouleur, Item, Matiere, OccasionKey, SacType, Season, ShoeType, Tons } from "./types";
import { CATLABEL, OCC_FORMALITY, SUBTYPES } from "./data";

/**
 * Attributs du moteur de règles stylistiques (matière, coupe, formalité,
 * statement, métal, rôle de superposition). Matière et coupe sont
 * auto-détectées à la saisie du nom (comme la saison) mais restent
 * modifiables et jamais bloquantes ; les autres attributs sont de pures
 * déductions, jamais saisies par l'utilisatrice.
 */

// Liste élargie (recette 24/08/2026, signalé : liste trop courte pour que
// l'analyse photo puisse retenir la bonne matière sur des pièces réelles).
export const MATIERES: Matiere[] = [
  "Coton",
  "Lin",
  "Laine",
  "Cachemire",
  "Soie",
  "Viscose",
  "Cuir",
  "Daim",
  "Denim",
  "Velours",
  "Polyester",
  "Nylon",
  "Synthétique",
];
export const COUPES: Coupe[] = ["Serré", "Ajusté", "Ample"];

/** Pré-suggestion de matière à l'ajout — jamais imposée, l'utilisateur peut toujours la changer. */
export function detectMatiere(name: string): Matiere | null {
  const n = (name || "").toLowerCase();
  if (/cachemire|cashmere/.test(n)) return "Cachemire";
  if (/lin/.test(n)) return "Lin";
  if (/laine|pull|gilet|tricot|maille/.test(n)) return "Laine";
  if (/soie/.test(n)) return "Soie";
  if (/viscose/.test(n)) return "Viscose";
  if (/daim|suède|suede/.test(n)) return "Daim";
  if (/cuir|bottine|escarpin|mocassin|perfecto/.test(n)) return "Cuir";
  if (/jean|denim/.test(n)) return "Denim";
  if (/velours/.test(n)) return "Velours";
  if (/polyester/.test(n)) return "Polyester";
  if (/nylon/.test(n)) return "Nylon";
  if (/coton|t-shirt|chemise/.test(n)) return "Coton";
  if (/sweat|molleton|jogging|synthétique|synthetique/.test(n)) return "Synthétique";
  return null;
}

/** Pré-suggestion de coupe à l'ajout — jamais imposée, l'utilisateur peut toujours la changer. */
export function detectCoupe(name: string): Coupe | null {
  const n = (name || "").toLowerCase();
  if (/oversize|large|ample/.test(n)) return "Ample";
  if (/slim|moulant|ajusté/.test(n)) return "Ajusté";
  if (/skinny|serré/.test(n)) return "Serré";
  return null;
}

/** Coupe non pertinente pour ces catégories — masquée à la saisie. */
export function isCoupeApplicable(cat: CategoryKey): boolean {
  return !["chaussures", "sac", "bijou", "accessoire"].includes(cat);
}

/** Taille non pertinente pour ces catégories — masquée à la saisie. */
export function isSizeApplicable(cat: CategoryKey): boolean {
  return !["sac", "bijou", "accessoire"].includes(cat);
}

/**
 * Pré-suggestion de type de sac à l'ajout — jamais imposée, jamais bloquante.
 * Correctif 23/08/2026 (signalé : "Gourde de sport", un accessoire, catégorisée
 * à tort en sac) — l'ancien /sport|gym|fitness/ matchait ces mots seuls
 * n'importe où dans le nom, donc n'importe quel article "de sport" (gourde,
 * casquette, chaussettes...) était pris pour un sac de sport. Exige
 * désormais la mention explicite d'un sac (même esprit que les autres
 * branches ci-dessous, toutes ancrées sur le mot du produit lui-même).
 */
export function detectSacType(name: string): SacType | null {
  const n = (name || "").toLowerCase();
  if (/sac de sport|sac de gym|sac de fitness|gym bag/.test(n)) return "Sac de sport";
  if (/cabas/.test(n)) return "Cabas";
  if (/bandoulière/.test(n)) return "Bandoulière";
  if (/dos/.test(n)) return "Sac à dos";
  if (/pochette/.test(n)) return "Pochette";
  if (/\bsac\b/.test(n)) return "Sac à main";
  return null;
}

/** Pré-suggestion de type de bijou à l'ajout — jamais imposée, jamais bloquante. */
export function detectBijouType(name: string): BijouType | null {
  const n = (name || "").toLowerCase();
  if (/collier/.test(n)) return "Collier";
  if (/boucle/.test(n)) return "Boucles d'oreilles";
  if (/bracelet/.test(n)) return "Bracelet";
  if (/bague/.test(n)) return "Bague";
  if (/montre/.test(n)) return "Montre";
  return null;
}

/** Pré-suggestion de type d'accessoire à l'ajout — jamais imposée, jamais bloquante. */
export function detectAccessoireType(name: string): AccessoireType | null {
  const n = (name || "").toLowerCase();
  if (/ceinture/.test(n)) return "Ceinture";
  if (/foulard/.test(n)) return "Foulard";
  if (/écharpe/.test(n)) return "Écharpe";
  if (/casquette/.test(n)) return "Casquette";
  if (/chapeau/.test(n)) return "Chapeau";
  if (/lunette/.test(n)) return "Lunettes";
  if (/collant/.test(n)) return "Collants";
  if (/chaussette/.test(n)) return "Chaussettes hautes";
  if (/gourde/.test(n)) return "Gourde";
  if (/cravate|n(œ|oe)ud[ -]papillon/.test(n)) return "Cravate";
  return null;
}

/**
 * DES CHAUSSETTES (11/12/2026) : un accessoire de type « Chaussettes hautes » (le seul type de chaussettes en base, migration 0021) ou
 * nommé chaussettes / mi-bas. Le moteur ne les pose que dans les associations de style (logic.ts, chaussettesAssociees). Pure, testée.
 */
export function estChaussettes(i: Pick<Item, "cat" | "name" | "accessoireType">): boolean {
  return i.cat === "accessoire" && (i.accessoireType === "Chaussettes hautes" || /chaussette|mi-bas/i.test(i.name || ""));
}

/**
 * LE TYPE D'ACCESSOIRE D'UNE PIÈCE DU DRESSING, saisi ou déduit du nom.
 *
 * Mesuré le 22/09/2026 sur un dressing de sport : une « Casquette de course »
 * saisie sans dérouler le menu du type n'était plus proposée en Sport, la
 * liste blanche R-B11 refusant tout type inconnu. Or ce menu est facultatif —
 * seul le type de chaussure bloque la saisie (R-B6) — alors qu'au catalogue
 * `detectAccessoireType` lit toujours le nom. Deux chemins, deux résultats
 * pour la même casquette.
 *
 * La valeur saisie l'emporte toujours : la déduction ne comble qu'un vide,
 * elle ne corrige jamais un choix. Et un nom qu'aucune expression ne
 * reconnaît reste sans type — « Brassard réfléchissant » n'est pas deviné,
 * il est laissé inconnu, ce qui est la réponse honnête.
 *
 * Dérivée à la lecture, jamais écrite en base : la colonne `accessoire_type`
 * continue de ne contenir que ce que l'utilisatrice a choisi.
 */
export function accessoireTypeFor(
  cat: CategoryKey,
  saisi: AccessoireType | null | undefined,
  name: string
): AccessoireType | undefined {
  if (cat !== "accessoire") return undefined;
  return saisi ?? detectAccessoireType(name) ?? undefined;
}

/** Pré-suggestion de sous-type générique (haut, pull, bas, robe, veste, manteau...) — jamais imposée, jamais bloquante (sauf blocage produit pour veste/manteau, géré à la saisie). */
export function detectSubtype(cat: CategoryKey, name: string): string | null {
  const options = SUBTYPES[cat];
  if (!options) return null;
  const n = (name || "").toLowerCase();
  const found = options.find((opt) => n.includes(opt.toLowerCase()));
  if (found) return found;
  if (cat === "veste") {
    if (/perfecto/.test(n)) return "Perfecto";
    if (/jean|denim/.test(n)) return "Veste en jean";
    if (/légère|leger|coupe-vent/.test(n)) return "Veste légère";
  }
  if (cat === "manteau") {
    if (/imperméable|impermeable|k-way|kway/.test(n)) return "Imperméable";
  }
  return null;
}

const n = (it: Item) => (it.name + " " + it.color).toLowerCase();

/** Couleurs neutres : se combinent librement, ne comptent pas comme "accent". */
export const NEUTRAL_COLORS = new Set([
  "Blanc", "Blanc cassé", "Crème", "Sable", "Camel", "Caramel", "Chocolat",
  "Taupe", "Kaki", "Gris clair", "Gris", "Gris anthracite", "Noir", "Marine", "Denim", "Beige rosé",
  // Correctif 26/08/2026 (signalé, 3e occurrence : "lunettes de soleil
  // noires suggérées comme touche de couleur") — la liste ne couvrait que
  // les neutres les plus évidents, alors que isNeutralColor est le seul
  // garde-fou d'isColorAccent (R-S13) et d'isStatement (R-S5/R-S7) : les
  // deux échouent en mode ouvert, donc TOUT libellé absent d'ici passe pour
  // une couleur affirmée. Mesuré avant correctif : 22 accessoires sur 54
  // étaient éligibles à "touche de couleur", dont 4 beiges, 2 écrus et une
  // paire de lunettes écaille. Les teintes ci-dessous sont les neutres et
  // finitions réellement présents dans vestiaire_universel — ni des accents
  // (bordeaux, terracotta, rose poudré... restent volontairement dehors),
  // ni un élargissement de confort.
  "Écru", "Ivoire", "Beige", "Champagne", "Nude", "Écaille", "Cognac", "Brun", "Naturel",
]);

/**
 * Correspondance insensible à la casse et par sous-chaîne (correctif
 * 24/08/2026, signalé : lunettes de soleil noires suggérées comme "touche
 * de couleur" pour compléter une tenue) — une égalité stricte contre
 * NEUTRAL_COLORS ratait toute variante du nom stocké en base qui ne
 * correspond pas caractère pour caractère (ex. "Noir mat", casse
 * différente), laissant router à tort la pièce vers la branche "couleur
 * inconnue = accent" plutôt que "neutre".
 */
export function isNeutralColor(colorName: string): boolean {
  if (!colorName) return false;
  const c = colorName.toLowerCase();
  return Array.from(NEUTRAL_COLORS).some((n) => c.includes(n.toLowerCase()));
}

const MATIERE_DEFAULT_BY_CAT: Record<string, Matiere> = {
  chaussures: "Cuir",
  sac: "Cuir",
  bijou: "Synthétique",
  accessoire: "Synthétique",
  manteau: "Laine",
  veste: "Laine",
  pull: "Laine",
};

/** Matière dominante — la valeur saisie/suggérée sur la pièce prime, sinon déduite du nom. */
export function matiereOf(it: Item): Matiere {
  if (it.matiere) return it.matiere;
  return detectMatiere(it.name) || MATIERE_DEFAULT_BY_CAT[it.cat] || "Coton";
}

/**
 * LES MATIÈRES D'UN TRAJET (14/10/2026, demandé : « pour le voyage il ne faut pas privilégier du tissu denim ; une matière plus
 * confortable comme le coton stretch ou mélangé en automne-hiver, le lin ou le coton naturel en été ou au printemps »).
 * La colonne `matiere` du catalogue est un texte libre (« Lin / coton », « Coton piqué », « Viscose / élasthanne ») : la lecture se fait
 * par mots, sur la matière déclarée, sinon devinée du nom (matiereOf). ARBITRAGE ÉDITORIAL de la propriétaire, Voyage seul.
 */
const VETEMENTS_MATIERE: CategoryKey[] = ["haut", "pull", "veste", "manteau", "pantalon", "jean", "jupe", "short", "robe", "combinaison"];
const texteMatiere = (it: Item) => String(matiereOf(it)).toLowerCase();
/** Le denim : la catégorie jean, ou une matière qui le dit. */
export function estDenim(it: Item): boolean {
  return it.cat === "jean" || /denim|\bjean/.test(texteMatiere(it));
}
/**
 * Une matière confortable pour voyager à cette saison — vêtements seulement (une autre pièce est toujours « confortable »).
 *   · Automne / Hiver : coton stretch (élasthanne, stretch, jersey) ou coton mélangé (« coton / … », « … / coton », « mélangé »).
 *   · Printemps / Été : lin, ou coton naturel (sans fibre synthétique ni élasthanne).
 * Jamais le denim.
 */
export function matiereDeVoyage(it: Item, saison: Season): boolean {
  if (!VETEMENTS_MATIERE.includes(it.cat)) return true;
  if (estDenim(it)) return false;
  const m = texteMatiere(it);
  if (saison === "Automne / Hiver") return /coton/.test(m) && (/stretch|élasthanne|elasthanne|jersey|mélang|melang|\//.test(m));
  return /(^|[^a-z])lin($|[^a-z])/.test(m) || (/coton/.test(m) && !/élasthanne|elasthanne|polyester|polyamide|synth|nylon/.test(m));
}

/**
 * Pré-suggestion d'occasions à l'ajout d'une pièce (recette 24/08/2026,
 * "Ajouter une pièce" repensé — Capsela recommande plutôt que de demander à
 * l'utilisatrice de déterminer seule les 10 occasions compatibles).
 * Heuristique de premier jet, uniquement par catégorie (+ type de chaussure
 * pour distinguer le sport) — jamais imposée, modifiable via "Modifier les
 * occasions". À affiner plus tard avec un vrai signal de formalité si
 * besoin (matière, coupe...).
 */
const OCCASIONS_DEFAULT_BY_CAT: Partial<Record<CategoryKey, OccasionKey[]>> = {
  haut: ["quotidien", "travail_formel"],
  pull: ["quotidien", "cocooning"],
  pantalon: ["quotidien", "travail_formel"],
  jean: ["quotidien"],
  jupe: ["quotidien", "soiree"],
  short: ["quotidien", "sport"],
  robe: ["soiree", "date", "evenement_perso"],
  combinaison: ["soiree", "date"],
  veste: ["quotidien", "travail_formel", "date", "soiree"],
  manteau: ["quotidien", "travail_formel", "date", "soiree"],
  chaussures: ["quotidien", "travail_formel"],
  sac: ["quotidien", "travail_formel"],
  bijou: ["quotidien", "soiree"],
  accessoire: ["quotidien"],
};

export function suggestOccasions(cat: CategoryKey, shoeType?: ShoeType | null): OccasionKey[] {
  // « Voyage » ajouté le 14/10/2026 (« pour le voyage on privilégie des baskets ») : des baskets ajoutées au dressing le déclarent d'office.
  if (cat === "chaussures" && shoeType === "Baskets") return ["quotidien", "sport", "voyage"];
  return OCCASIONS_DEFAULT_BY_CAT[cat] || ["quotidien"];
}

/**
 * Les occasions retenues pour la pièce en cours d'ajout (27/09/2026, refonte
 * « Ajouter une pièce » : la section s'intitule « Occasions suggérées », elle
 * doit donc montrer la suggestion de Capsela). Tant que l'utilisatrice n'a
 * rien touché, c'est la suggestion pour la catégorie et le type de chaussure
 * AFFICHÉS — et non la valeur figée à l'ouverture du formulaire, qui restait
 * « Travail » quel que soit le chemin d'entrée (ouverture sur une catégorie,
 * sac, pièce non reconnue) et ne suivait pas un changement de type de
 * chaussure. Dès qu'elle en choisit une, sa sélection prime.
 */
export function occasionsRetenues(
  touchees: boolean,
  choisies: OccasionKey[],
  cat: CategoryKey,
  shoeType?: ShoeType | null
): OccasionKey[] {
  return touchees ? choisies : suggestOccasions(cat, shoeType);
}

/**
 * Genre/nombre grammatical d'une catégorie, et accord des couleurs
 * variables. Déplacés de logic.ts le 27/09/2026 (refonte « Ajouter une
 * pièce », signalé : « Robe longue noir ») : suggestName, ci-dessous, en a
 * besoin et logic.ts importe déjà ce module — l'inverse aurait créé un cycle.
 * Même table, même accord : aucun second moteur d'accord.
 */
export type Gender = "m" | "f";
export interface NounInfo { gender: Gender; plural?: boolean }

export const CAT_GENDER: Record<CategoryKey, NounInfo> = {
  haut: { gender: "m" }, pull: { gender: "m" }, pantalon: { gender: "m" }, jean: { gender: "m" },
  jupe: { gender: "f" }, short: { gender: "m" }, robe: { gender: "f" }, combinaison: { gender: "f" },
  veste: { gender: "f" }, manteau: { gender: "m" }, chaussures: { gender: "f", plural: true },
  sac: { gender: "m" }, bijou: { gender: "m" }, accessoire: { gender: "m" },
};

/**
 * Accord des rares couleurs qui sont de vrais adjectifs variables en
 * français (blanc/noir/gris, doré/argenté/cuivré). Toutes les autres
 * couleurs de la palette Capsela sont des noms employés comme couleur
 * (kaki, marine, corail, terracotta, chocolat, moutarde, camel, taupe,
 * denim, prune, bordeaux, crème, sable, brique, perle, bronze...) ou des
 * couleurs composées (ex. "blanc cassé", "vert sauge", "gris clair") —
 * grammaticalement invariables dans les deux cas, jamais accordées.
 */
const COLOR_AGREEMENT: Record<string, { m: string; f: string; mp: string; fp: string }> = {
  blanc: { m: "blanc", f: "blanche", mp: "blancs", fp: "blanches" },
  noir: { m: "noir", f: "noire", mp: "noirs", fp: "noires" },
  gris: { m: "gris", f: "grise", mp: "gris", fp: "grises" },
  "doré": { m: "doré", f: "dorée", mp: "dorés", fp: "dorées" },
  "argenté": { m: "argenté", f: "argentée", mp: "argentés", fp: "argentées" },
  "cuivré": { m: "cuivré", f: "cuivrée", mp: "cuivrés", fp: "cuivrées" },
};

export function agreeColor(colorName: string, info: NounInfo): string {
  const forms = COLOR_AGREEMENT[colorName.trim().toLowerCase()];
  if (!forms) return colorName.toLowerCase();
  if (info.plural) return info.gender === "f" ? forms.fp : forms.mp;
  return info.gender === "f" ? forms.f : forms.m;
}

/**
 * Nom composé automatiquement à la fin de l'analyse photo (recette
 * 24/08/2026, "Manteau en laine chocolat") — jamais imposé, appliqué
 * uniquement tant que l'utilisatrice n'a pas touché le champ elle-même
 * (addNameTouched, store.tsx). Purement client, aucun appel OpenAI
 * supplémentaire : recompose simplement les champs déjà détectés.
 *
 * Correctif 25/08/2026 (signalé : "Midi bordeaux" sans catégorie) — la
 * catégorie ouvrait systématiquement le nom, sous_type ne servait que de
 * repli ; en réalité sous_type REMPLAÇAIT la catégorie dès qu'il était
 * renseigné (le cas le plus courant après une analyse photo), d'où sa
 * disparition. La catégorie est désormais toujours en tête ; le sous-type
 * ne s'ajoute que s'il apporte une précision réelle (pas déjà contenu dans
 * le libellé de catégorie, ex. "Blazer" dans "Veste / Blazer").
 */
export function suggestName(
  cat: CategoryKey,
  subtype: string | null | undefined,
  matiere: Matiere | null | undefined,
  colorName: string | null | undefined
): string {
  const catLabel = CATLABEL[cat];
  const parts = [catLabel];
  const subtypeTrim = subtype?.trim();
  if (subtypeTrim && !catLabel.toLowerCase().includes(subtypeTrim.toLowerCase())) {
    parts.push(subtypeTrim.toLowerCase());
  }
  if (matiere) parts.push(`en ${matiere.toLowerCase()}`);
  // La couleur s'accorde au libellé de catégorie, toujours en tête du nom
  // (27/09/2026, signalé : « Robe longue noir ») : « Robe longue noire »,
  // « Chaussures blanches ». « en laine » n'est qu'un complément, il ne
  // change pas le nom auquel la couleur se rapporte.
  if (colorName) parts.push(agreeColor(colorName, CAT_GENDER[cat]));
  return parts.join(" ");
}

/**
 * Coupe interne à 3 états (utilisée par R-B4/R-S11/rolePieceOf) — la coupe
 * saisie/suggérée sur la pièce prime (Serré/Ajusté → "ajusté", Ample →
 * "oversize"), sinon déduite du nom. Par défaut "regular".
 */
export function coupeOf(it: Item): "ajusté" | "regular" | "oversize" {
  if (it.coupe === "Ample") return "oversize";
  if (it.coupe === "Serré" || it.coupe === "Ajusté") return "ajusté";
  const text = n(it);
  if (/oversize|large|ample|évasé/.test(text)) return "oversize";
  if (/ajusté|moulant|slim|cintré|côtelé/.test(text)) return "ajusté";
  return "regular";
}

/**
 * Niveau de formalité de la pièce elle-même (0 sport → 4 habillé), déduit du
 * nom. Sert à comparer une tenue au niveau_formalite_min de l'occasion
 * (R-B3) et à l'écart de formalité entre pièces (R-B2).
 */
/**
 * LES NOMS QUI DÉSIGNENT UN VÊTEMENT DE SPORT, et donc une formalité 0.
 *
 * Élargie le 22/09/2026. La liste d'origine — sweat, jogging, molleton,
 * legging, coupe-vent, survêt — ne reconnaissait ni « T-shirt de running »,
 * ni « Débardeur de sport », ni « Short de running ». Ces pièces valaient
 * donc 1, et R-B11 exige 0 : une utilisatrice qui saisissait sa vraie tenue
 * de course la voyait refusée du Sport.
 *
 * Le trou était déjà connu : SPORT_RAW (catalog.ts) porte un
 * `niveauFormalite: 0` explicite justifié par « les noms ne matchent pas tous
 * l'heuristique de formalityOf ». Il avait été contourné là, jamais rebouché
 * ici.
 *
 * PORTÉE RÉELLE, et c'est ce qui rend l'élargissement peu risqué :
 * `formalityOf` rend `niveauFormalite` dès qu'il est renseigné, et toute
 * ligne de vestiaire_universel le renseigne. Cette lecture de nom ne sert
 * donc qu'aux pièces qui n'en ont pas — le dressing personnel, dont la table
 * n'a pas la colonne.
 *
 * LE FAUX POSITIF ASSUMÉ : « veste sport » désigne en français un blazer
 * décontracté, qui tomberait ici à 0 au lieu de 3. Aucune couleur de la
 * palette ni aucun sous-type proposé à la saisie ne déclenche la règle — cela
 * a été vérifié, et un test le revérifie à chaque exécution.
 */
const MOTS_SPORT =
  /sweat|jogging|molleton|legging|coupe-vent|survêt|running|sport|training|fitness|yoga|trail|brassière|technique/;

/**
 * UN VÊTEMENT DE SPORT (01/11/2026) : déclaré au niveau sport (0), ou nommé comme tel (MOTS_SPORT : training, coupe-vent, technique…).
 * Sert à R-B24 : une veste de sport ne se porte pas sur une robe. Même faux positif assumé que formalityOf (« veste sport »).
 */
export function vetementDeSport(it: Item): boolean {
  return it.niveauFormalite === 0 || MOTS_SPORT.test(n(it));
}

/**
 * LES CHAUSSURES D'UN VÊTEMENT DE SPORT (R-S29, 20/11/2026) : des baskets (baskets ou chaussure de sport, formalité 0) — ou des
 * chaussures d'intérieur (précisé le 20/11/2026 : « ou des chaussons pour les occasions télétravail et cocooning »). Les chaussons
 * n'apparaissent qu'à la maison (R-B13 du moteur) : admis ici partout, ils ne sortent de fait qu'en Télétravail et en Cocooning.
 */
export function chaussureAvecSport(it: Item): boolean {
  return it.shoeType === "Baskets" || it.shoeType === "Chaussures d'intérieur" || formalityOf(it) === 0;
}

/**
 * UNE TENUE DE SPORT, AU SENS STRICT (20/11/2026, demandé en capture d'une brassière sur une jupe et un trench : « pas de brassière ou
 * tenue de sport avec des pièces non sport ») : déclarée au niveau sport (0), ou nommée comme une pièce qui ne se porte que pour le
 * sport (brassière, legging, jogging, survêtement, running, fitness, yoga, training, cycliste). Plus étroit que vetementDeSport : un
 * sweat, un molleton ou un coupe-vent se portent aussi en ville, avec un jean — ils ne déclenchent pas la règle (R-S30), mais ils
 * comptent comme pièces de sport pour accompagner une tenue de sport.
 */
const MOTS_TENUE_SPORT = /brassière|legging|jogging|survêt|running|fitness|yoga|training|cycliste/;
export function tenueDeSport(it: Item): boolean {
  return it.niveauFormalite === 0 || MOTS_TENUE_SPORT.test(n(it));
}

/**
 * Ce qui accompagne une tenue de sport (R-S30) : un vêtement de sport (vetementDeSport : sweat, coupe-vent…), ou une base qui se porte
 * aussi pour le sport — le t-shirt et le débardeur (20/11/2026 : un jogging et un t-shirt restent une tenue juste).
 */
const MOTS_BASE_SPORT = /t-shirt|tee-shirt|débardeur/;
export function vaAvecLeSport(it: Item): boolean {
  return vetementDeSport(it) || (it.cat === "haut" && (MOTS_BASE_SPORT.test(n(it)) || ["T-shirt", "Débardeur"].includes(it.subtype ?? "")));
}

/** Les catégories de vêtements (hors chaussures, sacs, bijoux, accessoires) : celles que R-S30 accorde entre elles. */
export const CATS_VETEMENTS = ["haut", "pull", "pantalon", "jean", "jupe", "short", "robe", "combinaison", "veste", "manteau"] as const;
export const estVetement = (it: Item): boolean => (CATS_VETEMENTS as readonly string[]).includes(it.cat);

/**
 * LA FORMALITÉ D'UNE PIÈCE DU DRESSING SUIT SES OCCASIONS (03/12/2026, demandé : « associe les niveaux de formalité aux pièces du
 * dressing selon les occasions choisies » ; arbitré : « Mixte → 2 » et « le plus haut des deux »). Une pièce du dressing ne saisit pas
 * de niveau : il se lisait sur le seul nom, et une robe au nom neutre déclarée Soirée valait 1, comme une robe t-shirt — elle passait
 * pour une pièce de voyage (R-S33). Le niveau des occasions cochées (OCC_FORMALITY : Sport 0 ; Quotidien, Cocooning, Voyage 1 ;
 * Travail, Rendez-vous, Soirée 3 ; Cérémonie 4) :
 *   · toutes habillées (≥ 3) : la moins habillée d'entre elles (Travail + Cérémonie = 3) ;
 *   · habillées et décontractées mêlées : 2 (robe Quotidien + Soirée) ;
 *   · toutes décontractées : 1, 0 pour une pièce de Sport seulement.
 * Les catalogues gardent leur niveau propre : seules les pièces du dressing (id hors catalogue) sont concernées. null : aucune occasion
 * connue. ARBITRAGE ÉDITORIAL.
 */
export function formaliteDesOccasions(occasions: readonly string[] | null | undefined): number | null {
  const niveaux = (occasions ?? []).map((o) => OCC_FORMALITY[o as OccasionKey]).filter((f): f is number => typeof f === "number");
  if (!niveaux.length) return null;
  const habillees = niveaux.filter((f) => f >= 3);
  if (habillees.length === niveaux.length) return Math.min(...habillees);
  if (habillees.length) return 2;
  return niveaux.every((f) => f === 0) ? 0 : 1;
}

export function formalityOf(it: Item): number {
  if (it.niveauFormalite != null) return it.niveauFormalite;
  const text = n(it);
  if (it.shoeType === "Baskets" || MOTS_SPORT.test(text)) return 0;
  // Le plus haut des deux : le nom (3 ou 4), ou les occasions d'une pièce du dressing. La cravate (09/12/2026, R-S39) est habillée
  // par nature : sans cela, une cravate du dressing sans formalité saisie tombait à 1 et le plancher des tenues habillées l'écartait.
  const parLeNom = /soie|tailleur|smoking|paillet|dentelle/.test(text) && /robe|blouse|combinaison/.test(text) ? 4 : /tailleur|blazer|escarpin|chemis|blouse|gilet|robe chemise|robe droite|cravate|n(œ|oe)ud[ -]papillon/.test(text) ? 3 : null;
  // Hors catalogue : même seuil que isCatalogId (catalog.ts), recopié pour ne pas importer catalog.ts, qui importe ce module.
  const parLesOccasions = it.id >= 1001 ? null : formaliteDesOccasions(it.occasion);
  if (parLeNom != null) return Math.max(parLeNom, parLesOccasions ?? 0);
  return parLesOccasions ?? 1;
}

/**
 * DES CHAUSSURES HABILLÉES POUR UNE SOIRÉE (R-S25, 01/11/2026, demandé : « pour une sortie en soirée propose des chaussures habillées
 * pour les femmes ; s'il n'y en a aucune, indique qu'une paire est manquante »). Une paire à talons (escarpins, sandales à talons,
 * slingbacks, ou un talon écrit dans le nom : bottines à talon, escarpins talon moyen…), ou une paire déclarée habillée (niveau 4).
 * Ni des mocassins ni des derbies, même « à petit talon » : business casual, pas habillés.
 */
export function chaussureHabillee(it: Item): boolean {
  if (it.cat !== "chaussures") return false;
  if (it.shoeType && ["Escarpins", "Sandales à talons", "Slingbacks"].includes(it.shoeType)) return true;
  if (it.niveauFormalite != null && it.niveauFormalite >= 4) return true;
  // « Mocassins à petit talon » : un talon dans le nom ne rend pas habillée une chaussure de jour (mesuré le 01/11/2026 : déclarés
  // Quotidien et Travail, ils entraient dans six capsules comme paire de soirée sans jamais servir une soirée).
  if (it.shoeType && ["Mocassins", "Derbies", "Baskets", "Ballerines"].includes(it.shoeType)) return false;
  return /talon|escarpin/i.test(`${it.name} ${it.subtype ?? ""}`);
}

/**
 * Finitions métalliques — dorées, argentées, cuivrées et leurs variantes
 * patinées. Neutres par nature : une chaîne dorée n'attire pas l'œil comme
 * une pièce colorée, c'est une finition. Extrait ici (correctif 26/08/2026)
 * parce que la même liste vivait en local dans computeLookScore pour R-S13 :
 * deux copies qui divergent, c'est exactement ce qui a laissé "Doré vieilli"
 * passer entre les mailles du correctif du 23/08. Une seule définition,
 * lue par R-S5 et R-S13.
 *
 * Comparaison par sous-chaîne, jamais par égalité : la base contient
 * "Doré vieilli", "Argent vieilli", "Doré / pierre", "Or rose".
 */
const METAL_FINISHES = ["doré", "or ", "argent", "cuivré", "bronze", "perle"];
export function isMetallicFinish(colorName: string | null | undefined): boolean {
  if (!colorName) return false;
  const c = colorName.toLowerCase();
  return METAL_FINISHES.some((m) => c.startsWith(m) || c.includes(` ${m}`) || c === m.trim());
}

/**
 * Bijoux et accessoires dont le VOLUME ou le DESIGN fait l'accent, quelle
 * que soit la finition (recette 26/08/2026) — une manchette imposante ou un
 * collier plastron reste une pièce forte même en doré. Restreint à bijou/
 * accessoire à dessein : "oversize" et "épais" qualifient aussi des
 * vêtements (hoodie oversize, pull épais) où ils décrivent un confort, pas
 * une intention d'accent. Élargir aux vêtements est un arbitrage distinct,
 * pas un effet de bord de celui-ci.
 */
const STATEMENT_DESIGN_RE = /sculptur|plastron|manchette|chunky|imposant|statement|massif|multirang|xxl|oversize|épais/;

/** Pièce "statement" (imprimé fort, couleur vive, volume affirmé) — R-S5, R-S7. */
export function isStatement(it: Item): boolean {
  if (it.statement != null) return it.statement;
  const text = n(it);
  if (/imprimé|paillet|clouté|brodé|fleuri|graphique|rayé/.test(text)) return true;
  // Volume/design d'un bijou ou d'un accessoire — prime sur la finition :
  // des créoles épaisses dorées comptent, une chaîne fine dorée non.
  if ((it.cat === "bijou" || it.cat === "accessoire") && STATEMENT_DESIGN_RE.test(text)) return true;
  // Finition métallique seule : jamais un accent (correctif 26/08/2026,
  // signalé — alignement de R-S5 sur R-S13, qui excluait déjà les métaux
  // depuis le 23/08 alors que R-S5 les comptait encore).
  if (isMetallicFinish(it.color)) return false;
  return !isNeutralColor(it.color) && it.color !== "Beige rosé";
}

/** Métal dominant — pertinent pour bijou/accessoire uniquement. */
export function metalOf(it: Item): "or" | "argent" | "aucun" {
  if (it.cat !== "bijou" && it.cat !== "accessoire") return "aucun";
  if (it.metalDominant) return it.metalDominant;
  const text = n(it);
  if (/dor[ée]/.test(text)) return "or";
  if (/argent[ée]/.test(text)) return "argent";
  return "aucun";
}

/** Types de haut jamais portés ouverts par-dessus un autre haut/une robe, même en coupe oversize — un t-shirt ample reste un t-shirt, pas une chemise ouverte (correctif 21/08/2026, signalé : t-shirt oversize proposé en layering sur une robe). */
const NEVER_LAYER_RE = /t-shirt|d[ée]bardeur|\bpolo\b|crop top|maillot|jersey|bandeau|brassière/;

/**
 * Rôle de la pièce dans la superposition — catégories haut et pull uniquement.
 * ajusté/regular → base (portée en dessous), oversize → calque (par-dessus),
 * sauf les types NEVER_LAYER_RE qui restent "base" quelle que soit la coupe.
 */
export function rolePieceOf(it: Item): "base" | "calque" | "piece_unique" {
  if (it.cat !== "haut" && it.cat !== "pull") return "piece_unique";
  if (it.rolePiece) return it.rolePiece;
  if (NEVER_LAYER_RE.test(((it.subtype || "") + " " + it.name).toLowerCase())) return "base";
  return coupeOf(it) === "oversize" ? "calque" : "base";
}

/**
 * OUVERTE / FERMÉE — la seule distinction que le catalogue sait exprimer.
 *
 * Arbitrage éditorial du 31/08/2026 : « une maille fermée peut être le dessus
 * principal ou être portée sous une pièce extérieure ; elle ne doit pas être
 * superposée à une autre maille fermée » et « pas de pull en été, juste des
 * gilets ou vestes ». Critère retenu : L'OUVRABILITÉ RÉELLE — un sweat zippé
 * s'ouvre comme un cardigan, un hoodie non.
 *
 * POURQUOI UN PRÉFIXE ET NON UNE ÉGALITÉ. `subtype` vient de la colonne
 * `sous_type`, TEXTE LIBRE jamais normalisé : la base écrit « Pull col roulé »,
 * « Cardigan structuré », « Gilet sans manches épais ». Le vocabulaire canonique
 * SUBTYPES ("Pull", "Gilet", "Cardigan", "Col roulé") n'y apparaît quasiment
 * jamais. La version précédente de cette règle comparait par ÉGALITÉ STRICTE et
 * ne voyait donc 0 maille fermée sur 34 — mesuré, et confirmé par un bras
 * d'audit qui la neutralisait sans changer une seule métrique.
 *
 * CE QUE CETTE FONCTION NE DIT PAS : l'épaisseur. Aucune donnée du catalogue ne
 * la porte — `matiere` vaut "Laine" pour 40 pulls sur 56, du cardigan fin au
 * pull épais, et `coupe` n'est renseigné que sur 8 pièces avec une seule valeur
 * distincte. La déduire d'un libellé referait exactement l'erreur ci-dessus,
 * en silence. Décision produit du 31/08/2026 : aucune notion d'épaisseur n'est
 * créée tant que le catalogue ne sait pas l'exprimer.
 */
export type FermetureMaille = "fermée" | "ouverte";

/** Préfixes de sous-type qui désignent une maille s'enfilant par la tête. */
const MAILLE_FERMEE_PREFIXES = ["pull", "col roule", "hoodie", "sweat"];
/** Préfixes qui désignent une maille s'ouvrant sur le devant. */
const MAILLE_OUVERTE_PREFIXES = ["cardigan", "gilet", "veste en maille"];
/** L'ouvrabilité réelle prime sur le préfixe : « Sweat à capuche zippé » s'ouvre. */
const MAILLE_ZIPPEE_RE = /\bzipp/;

const sansAccents = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase();

/**
 * Fermeture d'une maille, ou `null` hors de la catégorie `pull` — les autres
 * catégories ne relèvent pas de cet arbitrage, et une robe-pull (cat "robe")
 * n'est délibérément pas couverte ici : ce serait un autre périmètre.
 */
export function fermetureMaille(it: Item): FermetureMaille | null {
  if (it.cat !== "pull") return null;
  const st = sansAccents(it.subtype ?? "");
  if (MAILLE_ZIPPEE_RE.test(sansAccents(`${it.subtype ?? ""} ${it.name || ""}`))) return "ouverte";
  if (MAILLE_FERMEE_PREFIXES.some((p) => st.startsWith(p))) return "fermée";
  if (MAILLE_OUVERTE_PREFIXES.some((p) => st.startsWith(p))) return "ouverte";
  return null;
}

/** Teinte (0-360°) approximée depuis le hex, pour l'harmonie du cercle chromatique (R-S2). */
export function hueOf(hex: string): number {
  const v = hex.replace("#", "");
  const r = parseInt(v.slice(0, 2), 16) / 255;
  const g = parseInt(v.slice(2, 4), 16) / 255;
  const b = parseInt(v.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 0;
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  return h < 0 ? h + 360 : h;
}

/** Deux teintes sont adjacentes (≤40°) ou quasi complémentaires (150-210°) sur le cercle chromatique. */
export function huesHarmonious(hexA: string, hexB: string): boolean {
  const a = hueOf(hexA);
  const b = hueOf(hexB);
  const diff = Math.abs(a - b);
  const wrapped = Math.min(diff, 360 - diff);
  return wrapped <= 40 || (wrapped >= 150 && wrapped <= 210);
}

/** Saturation et luminosité (0-1) approximées depuis le hex — complète hueOf pour dériver tons/intensité. */
function satLightOf(hex: string): { s: number; l: number } {
  const v = hex.replace("#", "");
  const r = parseInt(v.slice(0, 2), 16) / 255;
  const g = parseInt(v.slice(2, 4), 16) / 255;
  const b = parseInt(v.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const s = max === min ? 0 : (l > 0.5 ? (max - min) / (2 - max - min) : (max - min) / (max + min));
  return { s, l };
}

/**
 * Ton chaud/froid de la couleur — la valeur stockée prime (source :
 * vestiaire_universel), sinon déduite du hex (teinte + quasi-neutres gris/
 * blanc/noir/très clairs ou très foncés rangés dans "les_deux"). Sert au
 * rapprochement avec l'affinité de palette du profil (Tons chauds/froids).
 */
export function tonsOf(it: Item): Tons {
  if (it.tonsCouleur) return it.tonsCouleur;
  const { s, l } = satLightOf(it.hex);
  if (s < 0.12 || l > 0.92 || l < 0.08) return "les_deux";
  const h = hueOf(it.hex);
  if (h < 70 || h >= 320) return "chauds";
  if (h >= 150 && h < 320) return "froids";
  return "les_deux";
}

/**
 * Intensité de la couleur — la valeur stockée prime (source :
 * vestiaire_universel), sinon déduite du hex (saturation/luminosité). Sert au
 * rapprochement avec l'intensité de palette du profil.
 */
export function intensiteOf(it: Item): IntensiteCouleur {
  if (it.intensiteCouleur) return it.intensiteCouleur;
  const { s, l } = satLightOf(it.hex);
  if (s < 0.18) return "douce";
  if (l < 0.35 && s > 0.3) return "intense";
  if (l > 0.6 && s > 0.35) return "lumineuse";
  return "melange";
}
