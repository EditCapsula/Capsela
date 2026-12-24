import { accordAPlusieursCouleurs, formeUnAccord } from "./accordsCouleurs";
import { estDansLUnivers } from "./univers";
import type { AccessoireType, CapsuleSeason, CategoryKey, DateContext, Item, OccasionKey, OutfitFailureReason, ShoeType, WorkMode } from "./types";
import type { Weather } from "./data";
import { BAS_CATS, CATLABEL, OCCASIONS, OCCASION_STYLE_PREFS, PREFS_ENTRETIEN, PREFS_SOIREE_HABILLEE, effectiveFormality, isBag, isRainy, isSunny, necessiteLeSoleil } from "./data";
import { detectAccessoireType, detectSacType, estChaussettes } from "./attributes";
import { BONUS_SILHOUETTE_RONDE_EN_PRODUCTION, bonusSilhouetteRonde, type Corpulence } from "./silhouetteRonde";
import { BONUS_COUPES_PREFEREES_EN_PRODUCTION, bonusCoupesPreferees } from "./coupesPieces";
import type { CoupePreferee } from "./preferencesSilhouette";
import { brasNus } from "./manches";
import { basCourt, couvreLesJambes, cuissardesPossibles, estBotteHaute, estCuissarde, portePantalon, vestePlusLongueQueLeManteau } from "./forme";
import { manteauTropLeger, manteauxParChaleur } from "./plafondManteau";
import { isCatalogId } from "./catalog";
import { contexteCapsule, currentSeasonKey, estDeSaison } from "./capsule";
import { accordVisage, candidatsCouleur, colorimetriePourPivot, type ColorimetrieMoteur } from "./colorimetrieMoteur";
import {
  agreeColor,
  CAT_GENDER,
  coupeOf,
  formalityOf,
  huesHarmonious,
  chaussureHabillee,
  vetementDeSport,
  chaussureAvecSport,
  tenueDeSport,
  estVetement,
  vaAvecLeSport,
  estDenim,
  fermetureMaille,
  matiereDeVoyage,
  isMetallicFinish,
  isNeutralColor,
  isStatement,
  matiereOf,
  metalOf,
  rolePieceOf,
  type Gender,
  type NounInfo,
} from "./attributes";

const BOTTOMS: CategoryKey[] = [...BAS_CATS, "jupe"];
/** Catégories haut du corps concernées par le rôle base/calque (R-B8, R-S11/S12). Exporté pour CreateLookScreen (règle "jamais 2 pièces base", brief design section 4). */
export const TOP_LAYER_CATS: CategoryKey[] = ["haut", "pull"];
/** Les catégories jamais écartées pour être sous leur température minimale : une couche ou des collants les complètent (R-B18, R-B19). */
const TEMP_COMPENSATED_CATS: CategoryKey[] = [...TOP_LAYER_CATS, "robe", "combinaison", "jupe", "short"];
/** Parmi elles, celles qu'une couche posée dessus complète ; la jupe et le short, eux, demandent des collants. */
const COMPLETEES_PAR_UNE_COUCHE: CategoryKey[] = [...TOP_LAYER_CATS, "robe", "combinaison"];
const TOP_OR_BOTTOM_CATS: CategoryKey[] = [...TOP_LAYER_CATS, ...BAS_CATS, "jupe"];
/** Pièces qui constituent une base valide sous une veste/un manteau (R-B9). */
const BASE_GARMENT_CATS: CategoryKey[] = ["haut", "robe", "combinaison"];
const OUTERWEAR_CATS: CategoryKey[] = ["veste", "manteau"];
/** Pièce unique remplaçant haut+bas (R-B5) — robe et combinaison, toujours équivalentes ici. */
const ONEPIECE_CATS: CategoryKey[] = ["robe", "combinaison"];

/** Catégories suivies pour l'anti-répétition (R-B7) et le calcul de formalité d'une tenue. Exporté pour CreateLookScreen (filtre dur du picker manuel, brief design section 4). */
export const CLOTHING_CATS: CategoryKey[] = [...TOP_LAYER_CATS, ...BAS_CATS, "jupe", "robe", "combinaison", "veste", "manteau"];
const ACCESSORY_CATS: CategoryKey[] = ["chaussures", "sac", "bijou", "accessoire"];
/**
 * Chaussures écartées sous la pluie ou la neige (R-B21). Jusqu'au 29/09/2026,
 * les seules sandales ; ÉLARGI LE 30/09/2026 (signalé : chaussures ouvertes
 * proposées sous la pluie ; liste arbitrée type par type le même jour) aux
 * mules et slingbacks (pied ou talon découvert) et aux espadrilles (toile et
 * semelle de corde, qui ne supportent pas l'eau). Les ballerines, mocassins,
 * escarpins, derbies, baskets, bottines et bottes restent autorisés. Une
 * chaussure sans type renseigné n'est pas écartée : rien ne dit qu'elle est
 * ouverte.
 */
export const CHAUSSURES_OUVERTES: ShoeType[] = ["Sandales", "Sandales à talons", "Mules", "Slingbacks", "Espadrilles"];

/**
 * R-B22 (08/10/2026, signalé : « même si cela fait partie du dressing, on ne peut pas pousser des sandales d'été en plein automne avec
 * 11° ») — les chaussures d'ÉTÉ (sandales, sandales à talons, espadrilles) ne sont jamais proposées sous 15°, quelle que soit la source
 * (capsule ou dressing réel) et quelles que soient les saisons que la pièce déclare : le dressing réel les déclare souvent sur toute
 * l'année, et l'exemption du 01/10 (sandales à talons de fête en automne) ne lève que la SAISON, jamais le thermomètre. 15° est le
 * seuil de cette exemption telle que mesurée (sandalesDeFete.test.ts : 15° passe, 5° non). ARBITRAGE ÉDITORIAL limité à ces trois
 * types : les mules et les slingbacks (portées avec des collants) ne sont pas concernées. Sans type renseigné, le nom décide.
 */
export const CHAUSSURES_D_ETE: ShoeType[] = ["Sandales", "Sandales à talons", "Espadrilles"];

/**
 * R-B23 (14/10/2026, signalé : « un sac à dos, même ajouté dans un dressing, ne doit pas être poussé pour une occasion habillée ») — le
 * sac à dos n'est jamais PROPOSÉ en Soirée, en Rendez-vous amoureux (tous les types de date, Verre et Activité compris) ni en
 * Événement / Cérémonie, quelle que soit la source. ARBITRAGE ÉDITORIAL de la propriétaire, le même jour, à ces trois occasions : Travail
 * / Bureau le garde. Règle de proposition (tirage, remplacement), pas d'interdiction : la création manuelle d'un look reste libre. Sans
 * type renseigné, le nom décide (detectSacType), comme pour les chaussures d'été.
 */
export const OCCASIONS_SANS_SAC_A_DOS: readonly OccasionKey[] = ["soiree", "date", "evenement_perso"];
export function estSacADos(i: Pick<Item, "cat" | "sacType" | "name">): boolean {
  return isBag(i) && (i.sacType ?? detectSacType(i.name)) === "Sac à dos";
}
export const SEUIL_CHAUSSURES_D_ETE = 15;

/**
 * R-S20 (22/10/2026, signalé : « là où je suis il fait plus de 25 degrés et tu proposes des mocassins ») — par forte chaleur, à partir de
 * SEUIL_CHAUSSURES_FERMEES, les chaussures fermées et chaudes cèdent la place aux autres paires du pool. Préférence MOLLE, appliquée
 * AVANT celle de l'occasion (R-S16, qui retient les mocassins en Voyage et au bureau) : elle ne filtre que s'il reste une autre paire —
 * un vestiaire de bureau qui n'a que des derbies et des mocassins garde ses chaussures. Dressing réel compris. ARBITRAGE ÉDITORIAL : les
 * mocassins sont le cas signalé ; derbies, bottines et bottes, de la même famille fermée et chaude, sont ajoutées par extension — liste
 * à confirmer par la propriétaire (AGENTS.md, point 7). Sans type renseigné, le nom décide.
 */
export const SEUIL_CHAUSSURES_FERMEES = 25;
export const CHAUSSURES_FERMEES_CHAUDES: ShoeType[] = ["Mocassins", "Derbies", "Bottines", "Bottes"];
export function estChaussureFermeeChaude(i: Pick<Item, "cat" | "shoeType" | "name">): boolean {
  if (i.cat !== "chaussures") return false;
  if (i.shoeType) return CHAUSSURES_FERMEES_CHAUDES.includes(i.shoeType);
  return /mocassin|derby|derbies|bottine|botte/i.test(i.name || "");
}
/** Les chaussures du pool sans les fermées et chaudes, par forte chaleur et s'il reste une autre paire ; sinon le pool tel quel. */
/**
 * R-S35 ET R-S36 — PAR GRAND FROID (04/12/2026, signalé à 0°, minimale -2° : une robe chemise, des collants et des ballerines, « pour ces
 * températures la tenue n'est pas assez chaude » ; arbitré le même jour : « chaussures fermées » et « une maille sur la robe », à 5° et
 * moins). Le manteau reste proposé à part (« Pour l'extérieur ») : ces deux règles portent sur la tenue elle-même.
 *   · R-S35 : des bottines, des bottes ou des baskets (estChaussureDeGrandFroid). Dure : sans paire fermée, aucune paire, et la tenue le
 *     signale. Les baskets s'y ajoutent le 06/12/2026 (précisé par la propriétaire : « tu peux mettre des baskets par grand froid ») :
 *     « chaussures fermées » visait les ballerines, mocassins et sandales ; écrire « bottines ou bottes » seulement faisait aussi
 *     entrer R-S35 en conflit avec R-S29 (un sweat part en baskets).
 *     Hors Sport (R-S29 : des baskets), hors maison (R-B13 : des chaussons) ; en soirée, où R-S25 veut une paire habillée, préférence
 *     molle seulement (l'arbitrage du 01/11/2026 n'a pas été rouvert).
 *   · R-S36 : une maille (pull, gilet, cardigan) par-dessus une robe — jamais sur une robe pull (R-B26), jamais un col roulé, pas si la
 *     tenue porte déjà une maille ou une veste (même rôle de couche, 21/08/2026). Sans maille dans le pool, rien n'est forcé. Hors Sport.
 */
export const SEUIL_GRAND_FROID = 5;
export const CHAUSSURES_DE_GRAND_FROID: ShoeType[] = ["Bottines", "Bottes", "Baskets"];
export function estChaussureDeGrandFroid(i: Pick<Item, "cat" | "shoeType" | "name">): boolean {
  if (i.cat !== "chaussures") return false;
  if (i.shoeType) return CHAUSSURES_DE_GRAND_FROID.includes(i.shoeType);
  return /bottine|botte|boots|basket|sneaker/i.test(i.name || "");
}

export function chaussuresPourLaChaleur<T extends Pick<Item, "cat" | "shoeType" | "name">>(pool: T[], weather?: Pick<Weather, "temp"> | null): T[] {
  if (!weather || weather.temp < SEUIL_CHAUSSURES_FERMEES) return pool;
  const legeres = pool.filter((i) => !estChaussureFermeeChaude(i));
  return legeres.some((i) => i.cat === "chaussures") ? legeres : pool;
}
/**
 * R-S41 — LES ASSOCIATIONS DE CHAUSSETTES (11/12/2026), dans cet ordre ; la première qui s'applique décide, et les chaussettes viennent
 * du pool (celles du style du profil). Pure, testée.
 *   1. Sandales à talons ou mules, sous 15°, avec un pantalon (femme) : des chaussettes fines — en lurex ou à paillettes pour une soirée.
 *   2. Une soirée de fêtes en intérieur (édition fêtes), mocassins ou derbies : paillettes (femme), jacquard d'hiver (homme).
 *   3. Mocassins et pantalon court, cigarette ou chino : des chaussettes blanches ou écru — la cheville soulignée (preppy).
 *   4. Mules ou sabots avec un pantalon large ou une jupe longue : des chaussettes côtelées en laine (bohème, casual chic).
 *   5. Chaussettes originales (rayures, motifs graphiques : style créatif) avec mocassins, derbies, ballerines ou baskets.
 *   6. Ballerines ou escarpins avec un pantalon (femme) : des chaussettes fines — en lurex ou à paillettes pour une soirée.
 *   7. Bottines avec une jupe ou une robe : la laine côtelée qui dépasse de la tige (bohème, casual chic).
 *   8. Bottines avec une jupe ou une robe : des chaussettes originales (créatif).
 * Les associations 6 à 8 (11/12/2026, validées par la propriétaire : « ok ») couvrent les chaussures que portent réellement les
 * capsules femme — la mesure du même jour montrait qu'aucune tenue femme n'entrait dans les associations 1 à 5 (docs/chaussettes.md).
 * Les associations 3 à 8 ne sont pas systématiques (PROBA_CHAUSSETTES_STYLE) : elles signent un look sans se répéter à chaque tenue.
 */
export const PROBA_CHAUSSETTES_STYLE = 0.6;
/** R-S42 : avec une jupe, une robe ou un short sous 15°, la part des tirages où les bottes hautes passent devant les autres paires. */
export const PROBA_BOTTES_HAUTES = 0.5;
export function chaussettesAssociees(p: {
  chaussure: Item;
  tenue: readonly Item[];
  pool: readonly Item[];
  gender: "femme" | "homme" | null;
  temp: number;
  occasion: OccasionKey;
  interieurFestif?: boolean;
  alea?: () => number;
  /** Mesure seulement (LeviersMesure.chaussettesSansAssociations) : les associations désactivées, par numéro. */
  sauf?: readonly number[];
}): Item | null {
  // JAMAIS AVEC DES COLLANTS (12/12/2026, signalé : une jupe, des collants et des chaussettes à rayures dans un look des fêtes) : les
  // collants couvrent déjà la jambe et le pied, une paire de chaussettes par-dessus n'est pas proposée.
  if (p.tenue.some((c) => c.cat === "accessoire" && (c.accessoireType === "Collants" || /collant/i.test(c.name ?? "")))) return null;
  const alea = p.alea ?? Math.random;
  const active = (n: number) => !p.sauf?.includes(n);
  const txt = (i: Item) => `${i.name ?? ""} ${i.subtype ?? ""}`.toLowerCase();
  const type = p.chaussure.shoeType ?? "";
  const pantalon = p.tenue.find((c) => c.cat === "pantalon" || c.cat === "jean");
  const jupeOuRobe = p.tenue.find((c) => c.cat === "jupe" || c.cat === "robe");
  const choisir = (re: RegExp, sauf?: RegExp) => {
    const c = p.pool.filter((i) => re.test(txt(i)) && !(sauf && sauf.test(txt(i))));
    return c.length ? c[Math.floor(alea() * c.length)] : null;
  };
  const soiree = p.occasion === "soiree" || p.occasion === "evenement_perso";
  // 1. Les sandales ou mules d'hiver avec un pantalon.
  if (p.gender === "femme" && p.temp < SEUIL_CHAUSSURES_D_ETE && (type === "Sandales à talons" || type === "Mules") && pantalon && !jupeOuRobe) {
    const fines = soiree ? choisir(/lurex|paillett/) ?? choisir(/fine/) : choisir(/fine/, /lurex|paillett/);
    if (fines) return fines;
  }
  // 2. La touche festive d'une soirée de fêtes.
  if (p.interieurFestif && (type === "Mocassins" || type === "Derbies")) {
    const festive = p.gender === "homme" ? choisir(/jacquard/) : choisir(/paillett|lurex/);
    if (festive && alea() < 0.8) return festive;
  }
  // 3. Mocassins et pantalon court : la cheville soulignée.
  if (type === "Mocassins" && pantalon && /cigarette|7\/8|court|cropped|chino|carotte/.test(txt(pantalon))) {
    const claires = choisir(/blanc|écru|ecru/, /laine/);
    if (claires && alea() < PROBA_CHAUSSETTES_STYLE) return claires;
  }
  // 4. Mules ou sabots, pantalon large ou jupe longue : la laine côtelée.
  if ((type === "Mules" || /sabot/.test(txt(p.chaussure))) && ((pantalon && /large|wide|palazzo|flare/.test(txt(pantalon))) || (jupeOuRobe && (jupeOuRobe.longueur === "longue" || /longue|maxi/.test(txt(jupeOuRobe)))))) {
    const laine = choisir(/laine/);
    if (laine && alea() < PROBA_CHAUSSETTES_STYLE) return laine;
  }
  // 5. Le créatif : des chaussettes originales.
  if (["Mocassins", "Derbies", "Ballerines", "Baskets"].includes(type) && (pantalon || jupeOuRobe)) {
    const originales = choisir(/rayure|graphique/);
    if (originales && alea() < PROBA_CHAUSSETTES_STYLE) return originales;
  }
  // 6. Ballerines ou escarpins avec un pantalon : la chaussette fine qui habille la cheville.
  if (active(6) && p.gender === "femme" && (type === "Ballerines" || type === "Escarpins") && pantalon && !jupeOuRobe) {
    const fines = soiree ? choisir(/lurex|paillett/) ?? choisir(/fine/) : choisir(/fine/, /lurex|paillett/);
    if (fines && alea() < PROBA_CHAUSSETTES_STYLE) return fines;
  }
  // 7 et 8. Bottines et jupe ou robe : la chaussette se voit au-dessus de la tige.
  if (type === "Bottines" && jupeOuRobe) {
    const laine = active(7) ? choisir(/laine/) : null;
    const originales = active(8) ? choisir(/rayure|graphique/) : null;
    const choix = laine && originales ? (alea() < 0.5 ? laine : originales) : laine ?? originales;
    if (choix && alea() < PROBA_CHAUSSETTES_STYLE) return choix;
  }
  return null;
}

/** Des sandales à talons noires (sandalesNoiresEnInterieurFestif) : le type, et la couleur déclarée ou le nom. Pure, testée. */
export function estSandaleNoireAtalons(i: Pick<Item, "cat" | "shoeType" | "name" | "color">): boolean {
  return i.cat === "chaussures" && i.shoeType === "Sandales à talons" && /\bnoir/i.test(`${i.color ?? ""} ${i.name ?? ""}`);
}

export function estChaussureDEte(i: Pick<Item, "cat" | "shoeType" | "name">): boolean {
  if (i.cat !== "chaussures") return false;
  if (i.shoeType) return CHAUSSURES_D_ETE.includes(i.shoeType);
  return /sandale|espadrille|tropézienne/i.test(i.name || "");
}

/**
 * Une veste/un manteau seul, sans pièce de base, n'est pas une tenue complète
 * (R-B9).
 *
 * Correctif 26/08/2026 (signalé : "un pull ne doit pas nécessairement être
 * porté avec un haut en dessous") — un pull comptait pour rien dans cette
 * règle, si bien que "col roulé + pantalon + manteau" était refusé à la
 * sauvegarde alors que c'est une tenue d'hiver parfaitement constituée. Un
 * pull dont le rôle est "base" (col roulé, col rond, col V...) vaut
 * désormais base à lui seul ; un pull "calque" (cardigan, gilet, maille
 * oversize) continue d'en exiger une sous lui, ce qui est bien le cas où le
 * layering est réellement obligatoire. La distinction vient de rolePieceOf(),
 * qui lit le rôle déclaré sur la pièce et retombe sinon sur la coupe — pas
 * d'heuristique de libellé ajoutée ici.
 */
function hasBaseGarment(items: Item[]): boolean {
  return items.some(
    (i) => BASE_GARMENT_CATS.includes(i.cat) || (i.cat === "pull" && rolePieceOf(i) === "base")
  );
}

/** R-B9 — vrai si la sélection contient une veste/un manteau sans pièce de base (haut, robe, combinaison) en dessous. */
export function violatesOuterwearRule(pieces: Item[]): boolean {
  return pieces.some((i) => OUTERWEAR_CATS.includes(i.cat)) && !hasBaseGarment(pieces);
}

/**
 * R-B11 — LES ACCESSOIRES QUI ONT UNE FONCTION SPORTIVE, nommés un par un.
 *
 * Une liste blanche et non une liste d'exclusions : un type ajouté plus tard
 * à `AccessoireType` doit être refusé en Sport tant que personne ne l'a
 * instruit, et non autorisé par défaut. C'est précisément l'inverse qui s'est
 * produit avec « Chapeau », entré en Sport sans décision.
 *
 * « Écharpe » et « Collants » ne figuraient dans aucune décision : ils
 * passaient par le seul effet de bord de la liste d'exclusions. Arbitré le
 * 22/09/2026 — retirés. La liste vaut donc exactement ce que la recette du
 * 22/08/2026 avait nommé, ni plus ni moins.
 *
 * Portée de cet arbitrage : l'occasion Sport, et elle seule. Une écharpe
 * reste évidemment disponible partout ailleurs.
 */
const ACCESSOIRES_SPORT: ReadonlySet<AccessoireType> = new Set<AccessoireType>([
  "Casquette",
  "Lunettes",
  "Chaussettes hautes",
  "Gourde",
]);

/** Les chaussures à talons (R-S24) : celles dont le talon est le type même. */
const CHAUSSURES_A_TALONS: readonly string[] = ["Escarpins", "Sandales à talons", "Slingbacks"];

/**
 * Contexte « à la maison » — Cocooning, ou Télétravail (sous-contexte de
 * travail_formel), jamais Présentiel. Partagé par R-B13/R-B14/R-B17, et lu
 * tel quel par le chargement du « Look du jour » (30/09/2026) : sans sac chez
 * soi (R-B14), la silhouette qui s'y compose n'en dessine pas.
 */
export function estContexteMaison(occasion: OccasionKey, workMode: WorkMode = "Présentiel"): boolean {
  return occasion === "cocooning" || (occasion === "travail_formel" && workMode === "Télétravail");
}

/**
 * R-B11 (Sport, liste blanche stricte) + R-B12/R-B13/R-B14 (Cocooning,
 * exclusions symétriques) — jamais relâchées, quelle que soit la source du
 * pool. Extrait de generateOutfit pour être réutilisé tel quel par le
 * picker manuel de Création de looks (brief design section 4, correctif
 * 22/08/2026 : ces règles n'existaient jusqu'ici que côté génération
 * automatique). workMode par défaut "Présentiel" : CreateLookScreen n'a pas
 * de sous-contexte Présentiel/Télétravail sélectionnable, donc isHomeContext
 * s'y limite naturellement à Cocooning.
 */
export function applySportCocooningFilter(
  items: Item[],
  occasion: OccasionKey,
  workMode: WorkMode = "Présentiel",
  /** Levier d'audit : reproduit l'avant du 01/11/2026 (une veste ou un manteau admis en Télétravail). */
  vesteEnTeletravail = false
): Item[] {
  let r = items;
  // La gourde n'a de fonction qu'en Sport (recette 22/08/2026, "valable que
  // pour le sport") — exclue de toute autre occasion, y compris du picker
  // manuel de Création de looks (même portée que les autres règles ici).
  if (occasion !== "sport") {
    r = r.filter((i) => i.accessoireType !== "Gourde");
  }
  // R-B25 (03/12/2026, signalé : une casquette bordeaux dans « Look 2 · Travail » de la Capsule ; demandé : « pas de casquette pour un
  // look travail ») — exclue de l'occasion Travail, présentiel comme télétravail, jamais relâchée. Le type saisi, sinon lu dans le nom
  // (une casquette du dressing saisie sans type). ARBITRAGE ÉDITORIAL limité à la casquette et à l'occasion Travail.
  if (occasion === "travail_formel") {
    r = r.filter((i) => i.cat !== "accessoire" || (i.accessoireType ?? detectAccessoireType(i.name)) !== "Casquette");
  }
  if (occasion === "sport") {
    // R-B11 — correspondance stricte, pas un seuil minimum : liste blanche
    // explicite par catégorie (section 22 du moteur de règles).
    // Correctif 22/08/2026 (signalé : ceinture proposée en Sport) — ceinture
    // et foulard n'ont aucune fonction sportive, contrairement à casquette/
    // lunettes/chaussettes hautes qui restent autorisées.
    // Correctif 22/09/2026 (signalé : chapeau fedora proposé en Sport) — ce
    // commentaire annonçait une liste blanche, le code écrivait une liste
    // noire de deux types. Tout accessoire hors ceinture et foulard passait
    // donc, y compris un fedora, et chaque type ajouté à AccessoireType
    // serait entré en Sport sans que personne ne l'ait décidé. La liste est
    // désormais explicite : ce qui n'y figure pas est refusé.
    // Correctif 22/08/2026 (signalé : "pour le sport ça doit toujours être
    // un sac de sport") — plus d'exception cabas/formalité 0 : seul le type
    // dédié "Sac de sport" est éligible, jamais relâché même si ça vide la
    // catégorie (même esprit que le reste de cette liste blanche).
    r = r.filter((i) => {
      if (i.cat === "chaussures") return formalityOf(i) === 0;
      if (i.cat === "sac") return i.sacType === "Sac de sport";
      if (i.cat === "bijou") return false;
      // Type non reconnu = refusé, comme tout ce qui n'est pas nommé dans la
      // liste. C'est le sens d'une liste blanche, et le contraire du défaut
      // qui laissait passer le fedora.
      if (i.cat === "accessoire") return i.accessoireType != null && ACCESSOIRES_SPORT.has(i.accessoireType);
      return formalityOf(i) === 0;
    });
  }
  // Contexte "à la maison" — Cocooning, ou Télétravail (sous-contexte de
  // travail_formel) : partagé par plusieurs règles (R-B13/R-B14/R-B17),
  // jamais en Présentiel.
  const isHomeContext = estContexteMaison(occasion, workMode);
  if (isHomeContext && !(occasion !== "cocooning" && vesteEnTeletravail)) {
    // R-B12 — pas de veste/manteau chez soi. Cocooning depuis toujours ; Télétravail depuis le 01/11/2026 (demandé, en capture d'un
    // trench sur une robe en télétravail : « en télétravail propose plutôt un gilet et pas de manteau ni de veste »). Le gilet est
    // posé plus loin dans generateOutfit (R-S27).
    r = r.filter((i) => !OUTERWEAR_CATS.includes(i.cat));
  }
  if (isHomeContext) {
    // R-B13/R-B17 — chaussures d'intérieur uniquement à la maison
    // (Cocooning et Télétravail).
    r = r.filter((i) => i.cat !== "chaussures" || i.shoeType === "Chaussures d'intérieur");
  } else {
    // R-B13 — symétrique : une chaussure d'intérieur n'apparaît jamais hors de ce contexte.
    r = r.filter((i) => i.cat !== "chaussures" || i.shoeType !== "Chaussures d'intérieur");
  }
  // R-B14 — aucun sac n'a de fonction chez soi.
  if (isHomeContext) {
    r = r.filter((i) => i.cat !== "sac");
  }
  return r;
}

/**
 * Un col roulé se porte seul : son col fait le haut, un top dessous ne se verrait pas
 * (02/10/2026, signalé sur une tenue de capsule : top en maille + pull col roulé).
 * Arbitrage limité au COL ROULÉ — les autres pulls restent superposables (31/08/2026).
 */
export function isColRoule(it: Item): boolean {
  return it.cat === "pull" && /col roul/.test(`${it.subtype ?? ""} ${it.name || ""}`.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase());
}

/**
 * R-B26 — PAS DE PULL NI DE GILET SUR UNE ROBE PULL (16/11/2026, demandé : « pas de pull ou de gilet sur une robe pull »). Une robe en
 * maille (« robe pull », « robe en maille », « robe tricot ») est déjà la maille de la tenue : aucune pièce de la catégorie pull
 * (pull, gilet, cardigan) ne se pose dessus — ni le calque d'une robe, ni le gilet du télétravail (R-S27), ni la compensation du
 * froid (R-B18, qui prend alors une veste ou un manteau), ni la maille ouverte d'une idée de tenue. Une veste, un manteau restent
 * possibles. Lue sur le nom et le sous-type, comme les autres familles de pièces.
 */
export function estRobePull(it: Pick<Item, "cat" | "name" | "subtype">): boolean {
  if (it.cat !== "robe") return false;
  const t = `${it.subtype ?? ""} ${it.name || ""}`.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  return /\bpull\b|\bmaille\b|tricot|\bknit/.test(t);
}

/**
 * R-B27 — PAS DE BLAZER AVEC UN SWEAT (03/12/2026, signalé sur « Ma sélection du moment » de la Capsule : t-shirt + sweat à capuche +
 * blazer ; demandé : « une veste blazer ne s'associe pas à un sweat »). Règle dure, dans les deux sens : une tenue qui porte un sweat
 * (sweat-shirt, hoodie, sweat à capuche, sweat zippé) ne reçoit pas de blazer, une tenue qui porte un blazer ne reçoit pas de sweat.
 * Limitée à ces deux familles (règle d'audit, point 7) : une veste en jean, un bomber, un perfecto restent possibles sur un sweat, un
 * pull ou un gilet restent possibles sous un blazer. Lue sur le nom et le sous-type, comme les autres familles de pièces.
 */
export function estSweat(it: Pick<Item, "cat" | "name" | "subtype">): boolean {
  if (it.cat !== "haut" && it.cat !== "pull") return false;
  return /sweat|hoodie|capuche/.test(`${it.subtype ?? ""} ${it.name || ""}`.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase());
}
export function estVesteBlazer(it: Pick<Item, "cat" | "name" | "subtype">): boolean {
  return it.cat === "veste" && /blazer/i.test(`${it.subtype ?? ""} ${it.name || ""}`);
}
/** R-B27 : la pièce `i` peut-elle rejoindre une tenue qui porte déjà `portees` ? */
export function blazerEtSweatCompatibles(i: Pick<Item, "cat" | "name" | "subtype">, portees: Pick<Item, "cat" | "name" | "subtype">[]): boolean {
  if (estVesteBlazer(i)) return !portees.some(estSweat);
  if (estSweat(i)) return !portees.some(estVesteBlazer);
  return true;
}

/** R-B10 — deux chemises/chemisiers ensemble, quel que soit leur rôle de superposition. */
function isShirtLike(it: Item): boolean {
  return it.subtype === "Chemise" || it.subtype === "Chemisier";
}

/**
 * CHEMISE AMPLE SUR UNE COMBINAISON SANS MANCHES (16/10/2026, demandé : « il faut autoriser une chemise ample sur une combinaison
 * sans manche »). Exception à R-B5 : la chemise ample s'y porte ouverte, comme une veste légère — les bras nus de la combinaison
 * l'appellent. Elle vaut dans tous les contextes, habillés compris, et quel que soit le rôle (base / calque) noté sur la chemise.
 * Les manches de la combinaison doivent être DÉCLARÉES « sans » (Item.manches, jamais déduites d'un nom) ; inconnues, R-B5 reste
 * entière. « Ample » se lit comme partout ailleurs (coupeOf : coupe « Ample » ou libellé oversize / ample / large).
 */
export function estChemiseAmple(it: Item): boolean {
  if (it.cat !== "haut" || coupeOf(it) !== "oversize") return false;
  return /^chemis/i.test(it.subtype ?? "") || /\bchemis/i.test(it.name);
}

export function chemiseAmpleSurCombinaison(dessus: Item, pieceUnique: Item): boolean {
  return pieceUnique.cat === "combinaison" && pieceUnique.manches === "sans" && estChemiseAmple(dessus);
}

/**
 * Maille FERMÉE (arbitrage éditorial du 31/08/2026) — deux d'entre elles ne se
 * superposent pas, exactement au même titre que deux chemises (R-B10). Comme
 * R-B10, la règle vise les SOUS-TYPES et non la catégorie : `pull` recouvre
 * aussi "Gilet" et "Cardigan" (cf. data.ts), qui restent des calques
 * parfaitement légitimes par-dessus une maille fermée — c'est même le cas
 * d'usage que R-B8 cite en exemple ("gilet léger"). Une interdiction par
 * catégorie aurait donc annulé une partie de la règle qu'elle complète.
 */
function isClosedKnit(it: Item): boolean {
  // Correctif du 31/08/2026 : cette fonction comparait `subtype` par ÉGALITÉ
  // STRICTE à "Pull" / "Col roulé". Mesuré sur le vestiaire réel, elle voyait
  // 0 maille fermée sur 34 — la base écrit « Pull col roulé », « Pull col
  // rond », jamais le mot seul. La règle était donc INERTE depuis son
  // écriture, ce qu'un bras d'audit la neutralisant a confirmé en rendant des
  // métriques strictement identiques à la production. La classification vit
  // désormais dans `fermetureMaille`, qui compare par préfixe.
  return fermetureMaille(it) === "fermée";
}

/**
 * Leviers de MESURE (31/08/2026) — tous facultatifs, tous inertes par défaut :
 * non renseignés, la génération se comporte exactement comme avant leur
 * introduction. Ils existent pour qu'un audit compare un avant et un après
 * DANS LA MÊME EXÉCUTION sans dupliquer le pipeline (cf. AGENTS.md,
 * « Conséquence pratique pour les scripts d'audit »), comme `capsuleSeason`
 * avant eux. Aucun appelant de production ne les passe, et un test verrouille
 * que leur absence reproduit le comportement livré.
 */
/** R-S28 (04/11/2026) : les rendez-vous où la tenue est décontractée d'abord — une activité, un cinéma ou une balade. */
/** R-B19 bis : la température sous laquelle une robe ou une jupe sans borne déclarée appelle des collants (05/11/2026). */
export const SEUIL_COLLANT_SANS_BORNE = 15;

export const DATES_DECONTRACTEES: readonly DateContext[] = ["Activité", "Cinéma / balade"];

export interface LeviersMesure {
  /**
   * LES ACCORDS DE COULEURS À LA WADA (12/11/2026, accordsCouleurs.ts) : `true` rend le comportement d'avant — une seule couleur
   * affirmée par tenue à la composition, et pas de R-S19 au score. Mesure seulement : aucun appelant de production ne le passe.
   */
  sansAccordsWada?: boolean;
  /** R-S20, le bonus de la silhouette ronde (15/11/2026, silhouetteRonde.ts) : true / false force la règle ; absent, la production. */
  silhouetteRonde?: boolean;
  /** R-S31, le bonus des coupes préférées (16/11/2026, coupesPieces.ts) : true / false force la règle ; absent, la production. */
  coupesPreferees?: boolean;
  /**
   * PLANCHER DE FORMALITÉ IMPOSÉ (11/11/2026, ouverture du niveau 2 « casual chic / smart casual ») : remplace, le temps d'une mesure,
   * le palier que l'occasion demande (effectiveFormality) au départ du repli de formalité. Mesure seulement : aucun appelant de
   * production ne le passe. R-B6 (baskets) garde son propre seuil.
   */
  plancher?: number;
  /**
   * CHAÎNE DE REPLI IMPOSÉE (11/11/2026, « go repli ») : remplace, le temps d'une mesure, FORMALITY_FALLBACK_CHAIN — par exemple
   * { 3: [3, 2, 1], 4: [4, 3, 2, 1] } pour se replier sur le casual chic avant le décontracté. Mesure seulement.
   */
  chaineDeRepli?: Partial<Record<number, number[]>>;
  /**
   * P1 — le tirage du haut principal s'ouvre aux pulls au lieu de la seule
   * catégorie "haut".
   *
   * `"base"` restreint l'ouverture aux pulls dont le rôle est déjà `base`,
   * `"tous"` l'étend à tous les pulls y compris les `calque`. La distinction
   * n'est pas cosmétique : R-B9 exige un vêtement de base sous une veste, et
   * `hasBaseGarment` n'accepte un pull que s'il est `base`. Ouvrir à `"tous"`
   * laisse donc un cardigan devenir dessus principal puis recevoir une veste,
   * ce qui viole R-B9 — la seule règle qui empêche réellement une tenue
   * d'être sauvegardée. Mesuré : 395 violations sur 12 800 tenues, contre
   * zéro en production.
   */
  pullCommeHautPrincipal?: "tous" | "base";
  /** R-S37 (04/12/2026) : `true` rend le comportement d'avant — jamais un pull comme haut principal, même par temps froid. Mesure seulement. */
  sansPullHautPrincipalParLeFroid?: boolean;
  /**
   * Reproduit le comportement d'AVANT l'ouverture de la seconde couche aux
   * pulls (31/08/2026) : seul le rôle "calque" y donnait accès, donc jamais un
   * pull de coupe fine. Conservé pour qu'un audit retrouve la ligne de base.
   */
  pullNonSuperposable?: boolean;
  /**
   * Reproduit le comportement d'AVANT le 22/09/2026 : la silhouette « robe »
   * est tirée même lorsqu'elle oblige l'échelle à abandonner l'occasion
   * déclarée, alors que haut + bas la respectait. Conservé pour qu'un audit
   * retrouve la ligne de base sans dupliquer le pipeline.
   */
  robeMemeSiOccasionRelachee?: boolean;
  /** Reproduit le comportement d'AVANT la règle des mailles fermées, pour en mesurer le coût réel. */
  superpositionMaillesFermees?: boolean;
  /** Reproduit le comportement d'AVANT R-S38 (09/12/2026) : pas de pull sur chemise en tenue habillée, et la superposition d'une chemise tirée à 35 % comme les autres. */
  sansPullSurChemise?: boolean;
  /** Reproduit le comportement d'AVANT les trois couches (09/12/2026) : une veste dans la tenue empêche le pull sur la chemise. */
  sansTroisCouches?: boolean;
  /** Reproduit le comportement d'AVANT le pull épais d'hiver (09/12/2026) : sous une veste, un pull de rôle « base » seulement, épais ou non. */
  sansPullEpaisSousVeste?: boolean;
  /** Reproduit le comportement d'AVANT R-S39 (09/12/2026) : aucune cravate tirée. */
  sansCravate?: boolean;
  /**
   * TRACE DE REPLI (07/09/2026) — observe l'échelle de `poolFor` sans la
   * modifier. Rien d'autre ne l'observe aujourd'hui, alors qu'elle décide du
   * contenu de chaque tenue : quand un barreau se vide, le suivant relâche la
   * météo, puis l'occasion déclarée.
   *
   * Pourquoi une trace plutôt qu'une reconstitution dans l'audit : un audit
   * du 07/09 a voulu attribuer les pièces portées hors de leur plage en
   * recalculant à côté ce qui « aurait dû » être éligible. Il ne reconstituait
   * que le filtre de température, alors que l'échelle filtre d'abord par
   * occasion, formalité et style — l'attribution était donc fausse sans que
   * rien ne le signale. Recopier l'échelle dans un script aurait reproduit ce
   * défaut en plus gros : c'est exactement la façon dont trois conclusions de
   * la phase 15 se sont révélées fausses (cf. AGENTS.md).
   *
   * Appelée une fois par appel de `poolFor`, uniquement si elle est fournie.
   * Elle ne peut rien changer : `poolFor` ignore sa valeur de retour et le
   * pool est calculé avant qu'elle soit appelée.
   */
  traceRepli?: (evenement: TraceRepli) => void;
  /**
   * Reproduit le comportement d'AVANT le 15/09/2026 : le barreau « météo
   * relâchée » de `poolFor` relâchait la température des DEUX côtés, borne
   * haute comprise. Conservé pour qu'un audit retrouve la ligne de base.
   *
   * Ce qui a changé et pourquoi. Signalé le 14/09, capture à l'appui : 28° à
   * Montreuil, et la tenue proposée était un blazer de laine SOUS un trench.
   * La capsule suivait la saison calendaire, donc à 28° `applyTempFilter`
   * vidait presque chaque catégorie et l'échelle descendait à ce barreau.
   *
   * Or les deux bornes n'ont pas la même nature. Sous son `min`, une pièce
   * reste portable — une autre couche compense, et c'est précisément ce que
   * `TEMP_COMPENSATED_CATS` et R-B18/R-B19 organisent. Au-dessus de son `max`,
   * rien ne compense : on ne retire pas la laine d'un manteau. Relâcher le
   * `min` produit une tenue imparfaite ; relâcher le `max` produit une tenue
   * fausse. Le barreau ne relâche donc plus que le `min`.
   *
   * Le risque était symétrique et il a été mesuré : une catégorie qui n'avait
   * que des pièces hors `max` pouvait devenir vide, donc une occasion se
   * perdre. Sur dix journées et 1600 tenues par bras, aucune occasion perdue.
   */
  replMeteoRelacheMax?: boolean;
  /**
   * Reproduit le comportement d'AVANT le 30/09/2026 : par temps frais, la
   * veste n'était qu'un tirage à 30 % (vesteProbability), et quand il
   * échouait la tenue partait sans couche avec, sous la tenue, la suggestion
   * « compléter avec une veste, il va faire frais ce soir » (R-S14). Conservé
   * pour qu'un audit retrouve la ligne de base dans la même exécution.
   *
   * Ce qui a changé et pourquoi. Signalé le 30/09 sur un top sans manches à
   * 18° : la veste qu'il lui faut arrivait en repli, dans une carte sous la
   * tenue, au lieu d'en faire partie. Elle entre désormais dans la tenue
   * elle-même (cf. `vesteFraicheRequise` dans generateOutfit) ; la suggestion
   * ne reste que là où le pool n'a aucune veste de saison à offrir.
   */
  vesteFraicheFacultative?: boolean;
  /** Reproduit le comportement d'AVANT le 02/12/2026 : une robe qui laisse les bras nus ne recevait une veste par temps frais qu'au hasard. */
  robeBrasNusSansVeste?: boolean;
  /** R-S29 possible (04/12/2026) : `true` rend le comportement d'avant — un vêtement de sport tiré même sans baskets admises. Mesure seulement. */
  sportPossibleIgnore?: boolean;
  /**
   * R-S29 possible par grand froid (06/12/2026) : `true` rend le comportement d'avant — la paire « compatible avec le sport » était
   * cherchée sans tenir compte de R-S35, donc un sweat partait en baskets par -2°. Mesure seulement.
   */
  sportPossibleSansGrandFroid?: boolean;
  /** R-B27 (03/12/2026) : `true` rend le comportement d'avant — un blazer peut accompagner un sweat. Mesure seulement. */
  blazerAvecSweat?: boolean;
  /** R-S35 et R-S36 (04/12/2026) : `true` rend le comportement d'avant — ni chaussures chaudes, ni maille sur la robe par grand froid. */
  sansReglesDeGrandFroid?: boolean;
  /** Reproduit le comportement d'AVANT le 03/12/2026 : un t-shirt par temps frais, sans veste, ne recevait une couche qu'au hasard (R-S34). */
  tshirtSansCouche?: boolean;
  /** Reproduit le comportement d'AVANT le 03/12/2026 : en Voyage, une robe habillée ou épaules nues par temps frais pouvait être le socle (R-S33). */
  robeHabilleeEnVoyage?: boolean;
  /**
   * Reproduit le comportement d'AVANT le 01/10/2026 : en automne, les
   * sandales à talons n'étaient jamais de saison, même pour une cérémonie ou
   * une sortie festive. Conservé pour qu'un audit retrouve la ligne de base.
   */
  sansSandalesDeFeteEnAutomne?: boolean;
  /** Reproduit le comportement d'AVANT le 08/10/2026 : les sandales et espadrilles ne sont pas écartées sous 15° (R-B22). */
  sansFiltreChaussuresDEte?: boolean;
  /** Reproduit le comportement d'AVANT le 11/12/2026 : aucune chaussette posée par les associations de style (R-S41). */
  sansChaussettes?: boolean;
  /** Reproduit le comportement sans les associations de chaussettes listées (numéros de chaussettesAssociees, R-S41). */
  chaussettesSansAssociations?: readonly number[];
  /** Reproduit le comportement d'AVANT le 11/12/2026 : en soirée, sous 15°, pas de sandales à talons noires, même avec des collants ou un pantalon (R-B22 bis). */
  sansSandalesAvecCollants?: boolean;

  /** Reproduit le comportement d'AVANT le 14/10/2026 : en Voyage, ni les baskets ni les pièces les plus décontractées ne sont préférées (R-S19). */
  sansConfortVoyage?: boolean;
  /** Reproduit le comportement d'AVANT le 30/10/2026 : en Voyage, une combinaison est tirée comme une robe (R-S21). */
  combinaisonEnVoyage?: boolean;
  /** Reproduit le comportement d'AVANT le 30/10/2026 : en Cocooning, une écharpe peut être tirée en accessoire (R-S22). */
  echarpeEnCocooning?: boolean;
  /** Reproduit le comportement d'AVANT le 30/10/2026 : deux pièces sans manches pouvaient se porter ensemble (R-S23). */
  deuxSansManches?: boolean;
  /** Reproduit le comportement d'AVANT le 30/10/2026 : en soirée et en cérémonie, les talons ne sont pas privilégiés pour une femme (R-S24). */
  sansTalonsEnSoiree?: boolean;
  /** Reproduit le comportement d'AVANT le 01/11/2026 : en soirée, une femme peut recevoir des chaussures non habillées (R-S25). */
  sansChaussuresHabilleesEnSoiree?: boolean;
  /** Reproduit le comportement d'AVANT le 20/11/2026 : un vêtement de sport pouvait partir avec des chaussures autres que des baskets (R-S29). */
  chaussuresLibresAvecSport?: boolean;
  /** Reproduit le comportement d'AVANT le 16/12/2026 : des bottes hautes avec un pantalon, et sans préférence avec une jupe (R-S42). */
  sansBottesHautes?: boolean;
  /** Reproduit le comportement d'AVANT le 01/12/2026 : des cuissardes pouvaient partir avec un pantalon, un jean ou une jupe longue (R-S32). */
  cuissardesAvecToutBas?: boolean;
  /** Reproduit le comportement d'AVANT le 20/11/2026 : une tenue de sport (brassière, legging…) pouvait recevoir des pièces non sport (R-S30). */
  sportAvecNonSport?: boolean;
  /** Reproduit le comportement d'AVANT le 01/11/2026 : une veste ou un manteau de sport peut se poser sur une robe (R-B24). */
  vesteDeSportSurRobe?: boolean;
  /** Reproduit le comportement d'AVANT le 01/11/2026 : en Voyage, sans haut ni bas de voyage, pas de relais par une tenue de sport (R-S26). */
  sansSportEnVoyage?: boolean;
  /** Reproduit le comportement d'AVANT le 01/11/2026 : en Télétravail, veste et manteau admis, pas de gilet posé (R-B12 étendue, R-S27). */
  vesteEnTeletravail?: boolean;
  /** Reproduit le comportement d'AVANT le 04/11/2026 : en Rendez-vous · Activité ou Cinéma / balade, les pièces décontractées ne sont pas préférées (R-S28). */
  sansDecontracteEnActivite?: boolean;
  /** Reproduit le comportement d'AVANT le 05/11/2026 : une robe ou une jupe sans température minimale déclarée n'appelle jamais de collants (R-B19 bis). */
  sansCollantParDefaut?: boolean;
  /** Reproduit le comportement d'AVANT le 16/12/2026 : une robe ou une jupe qui déclare sa température minimale n'appelle de collants que sous cette borne, même si elle est sous 15 °C (R-B19 ter). */
  collantSelonLaBorneDeLaPiece?: boolean;
  /** Reproduit le comportement d'AVANT le 22/10/2026 : les chaussures fermées et chaudes ne cèdent pas la place par forte chaleur (R-S20). */
  sansChaussuresLegeresParLaChaleur?: boolean;
  /** Reproduit le comportement d'AVANT le 17/11/2026 : un manteau sans meteo_max_temp pouvait être proposé à 22 °C et plus (SEUIL_SANS_EXTERIEUR). */
  sansPlafondExterieur?: boolean;
  /** Reproduit le comportement d'AVANT le 08/10/2026 : la saison déclarée d'une pièce du dressing pouvait être relâchée (repli « hors saison », exemption des sandales de fête). */
  saisonDeclareeRelachee?: boolean;
  /**
   * Reproduit le comportement d'AVANT le 01/10/2026 : la longueur des manches
   * (Item.manches, migration 0042) n'est pas lue. La veste par temps frais
   * était forcée pour tout « haut », et aucun haut n'était préféré au
   * thermomètre. Conservé pour qu'un audit retrouve la ligne de base.
   */
  manchesIgnorees?: boolean;
  /** Reproduit le comportement d'AVANT le 19/10/2026 : aucun manteau ajouté par le froid, et le manteau soumis au plancher de formalité. */
  sansManteauParLeFroid?: boolean;
  /**
   * Reproduit le comportement d'AVANT le 21/11/2026 : le manteau ajouté par le froid est tiré au hasard parmi les manteaux admis, trench
   * compris par 2°, au lieu du plus chaud à la température la plus basse de la journée (manteauxParChaleur, plafondManteau.ts).
   */
  manteauSansChaleur?: boolean;
  /**
   * R-B25, LA LONGUEUR DES COUCHES (12/11/2026, validé par la propriétaire : « une veste portée sous un manteau ne doit pas être plus
   * longue que lui » ; retour d'une testeuse : « robe longue noire + kimono + manteau court »). Une veste plus longue que le manteau tiré
   * par-dessus quitte la tenue — le manteau reste, la pièce principale dessous aussi (R-B9). Seulement quand les DEUX longueurs sont
   * connues (forme.ts) : sans elles, rien ne change. Mesurée par scripts/longueur-couches.audit.ts (n° 33), ACTIVE depuis le 12/11/2026
   * (validé). Levier de mesure : reproduit l'avant (aucune règle de longueur).
   */
  sansLongueurDesCouches?: boolean;
}

/**
 * Ce que le conseil de la veste peut affirmer (01/11/2026) : « il va faire frais ce soir » quand la température du SOIR est connue
 * (Weather.tempSoir), « il fait frais aujourd'hui » sinon — jamais une affirmation sur le soir sans prévision du soir.
 */
export function fraicheurDuSoir(weather: Pick<Weather, "tempSoir">): string {
  return weather.tempSoir != null ? "il va faire frais ce soir" : "il fait frais aujourd'hui";
}

/** Sous cette température, une tenue sans couche de dessus est à compléter d'une veste (R-S14) — le seuil de la suggestion, désormais aussi celui de la veste intégrée. */
export const SEUIL_SOIREE_FRAICHE = 21;

/**
 * LE MANTEAU PAR LE FROID (19/10/2026, signalé : « pour cette tenue pourquoi on ne pousse pas de manteau », tenue Cérémonie, robe, sous 12°).
 * Deux causes, deux règles, validées le même jour :
 *   · sous SEUIL_MANTEAU (le seuil où le qualificatif devient « chaude et enveloppante »), la tenue part avec un manteau de saison s'il en
 *     existe un — quelle que soit la base, robe comprise ; hors Cocooning et Sport, qui ont leurs propres règles ;
 *   · un manteau se porte par-dessus et s'enlève : le niveau d'habillement de l'occasion (R-B3) ne s'y applique pas. Formalité déduite du
 *     nom, quasi toujours 1 pour un manteau : en Cérémonie (plancher 4), aucun n'était jamais éligible. Pour une occasion habillée, seuls
 *     les manteaux techniques (doudoune, parka…) restent écartés.
 * ARBITRAGE ÉDITORIAL. Levier de mesure : LeviersMesure.sansManteauParLeFroid.
 */
export const SEUIL_MANTEAU = 12;
/**
 * TROIS COUCHES : CHEMISE, PULL, VESTE (09/12/2026, demandé par la propriétaire pour les looks Preppy : « tu peux avoir une chemise sous
 * un pull et au-dessus une veste et au-dessus un manteau »). À cette température et en dessous, R-S38 pose un pull fin entre la chemise
 * et la veste ; au-dessus, la veste seule suffit. Le manteau reste la pièce « Pour l'extérieur », par-dessus le tout (SEUIL_MANTEAU).
 */
export const SEUIL_TROIS_COUCHES = 15;
/**
 * UN PULL ÉPAIS SOUS LA VESTE EN HIVER (09/12/2026, précisé par la propriétaire : « la règle du pull fin sous la veste est ok en
 * automne mais en hiver cela peut être un pull plus épais »). Au-dessus de cette température — l'automne type est à 12° dans
 * capsule.ts —, le pull glissé sous la veste est fin (jamais estPullEpais) ; à cette température et en dessous — l'hiver type est à
 * 7° —, il peut être épais. Le rôle « calque » (ample) n'y entre qu'hors contexte habillé : R-B8 y signale toute pièce ample en
 * superposition, règle que celle-ci ne relâche pas.
 */
export const SEUIL_PULL_EPAIS = 10;
/**
 * LE CONSEIL « UN PULL PAR-DESSUS TA CHEMISE » (09/12/2026, demandé par la propriétaire : « même dans un style casual on peut
 * superposer chemise sous un pull » ; arbitré le même jour : « 12° et moins »). Cf. R-S40, computeLookScore.
 */
export const SEUIL_PULL_SUR_CHEMISE = 12;
/** Un pull épais, lu sur le nom et le sous-type comme les autres familles de pièces : épais, torsadé, grosse maille. */
export function estPullEpais(it: Pick<Item, "cat" | "name" | "subtype">): boolean {
  if (it.cat !== "pull") return false;
  return /epais|torsad|grosse maille/.test(`${it.subtype ?? ""} ${it.name || ""}`.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase());
}
/**
 * PLUS AUCUN VÊTEMENT D'EXTÉRIEUR À PARTIR DE 22 °C (17/11/2026, arbitré par la propriétaire, brief « Paramétrage des températures
 * maximales des vêtements d'extérieur ») : à partir de ce seuil, aucun manteau (manteau, trench, caban, doudoune, parka, imperméable) n'est
 * proposé, même sans meteo_max_temp déclarée — c'est le cas des manteaux ajoutés au dressing. En dessous, chaque pièce garde son propre
 * plafond (meteo_max_temp : trench 20°, manteau droit en laine 12°…). Les vestes et blazers ne sont pas concernés (pièces de la tenue).
 * Levier de mesure : LeviersMesure.sansPlafondExterieur.
 */
export const SEUIL_SANS_EXTERIEUR = 22;
/** Vrai quand la pièce est un vêtement d'extérieur et qu'il fait trop chaud pour en proposer un (SEUIL_SANS_EXTERIEUR). */
export function exterieurTropChaud(i: Pick<Item, "cat">, temperature: number): boolean {
  return i.cat === "manteau" && temperature >= SEUIL_SANS_EXTERIEUR;
}
const MANTEAU_TECHNIQUE = /doudoune|parka|anorak|k-?way|coupe-vent|polaire|softshell/i;
/** Un manteau échappe au plancher de formalité de l'occasion — sauf un manteau technique en contexte habillé. */
export function manteauHorsPlancher(i: Item, dressy: boolean): boolean {
  return i.cat === "manteau" && !(dressy && MANTEAU_TECHNIQUE.test(`${i.subtype ?? ""} ${i.name}`));
}
/** Une maille qui tient lieu de veste pour la soirée fraîche (R-S14) : ouverte sur le devant, ou à capuche. */
export function estCoucheDuSoir(i: Item): boolean {
  if (i.cat !== "pull") return false;
  return fermetureMaille(i) === "ouverte" || /capuche|hoodie/i.test(`${i.subtype ?? ""} ${i.name}`);
}

/**
 * Un événement de trace. Cf. LeviersMesure.traceRepli.
 *
 * `type: "début"` marque le commencement d'un tirage. Il est indispensable :
 * `generateOutfitWithFallback` appelle `generateOutfit` PLUSIEURS fois — une
 * par palier de la chaîne de formalité, et jusqu'à MAX_ATTEMPTS_PER_TIER fois
 * par palier. Sans ce marqueur, les traces des tentatives abandonnées se
 * mélangeraient à celles de la tenue réellement rendue, et toute attribution
 * bâtie dessus serait fausse. La tenue rendue est toujours celle du DERNIER
 * tirage : un consommateur segmente sur les marqueurs et ne garde que le
 * dernier segment.
 */
export interface TraceRepli {
  type: "début" | "repli";
  cats: CategoryKey[];
  /** L'appelant acceptait-il les deux derniers barreaux (relâchement de l'occasion) ? */
  essential: boolean;
  /** Index du barreau retenu. 0 = aucun repli. -1 = tous vides, dernier barreau rendu par défaut. */
  barreau: number;
  /** Nom du barreau retenu, pour lire une trace sans compter les index. */
  nom: string;
  /** Effectif de CHAQUE barreau, restreint à `cats` — de quoi voir ce que le moteur avait sous la main. */
  effectifs: number[];
}

/** Les barreaux, dans l'ordre, pour chacune des deux échelles de `poolFor`. */
const BARREAUX_ACCESSOIRES = [
  "saison + météo", "saison, météo relâchée", "hors saison + météo",
  "hors saison, météo relâchée", "occasion relâchée, saison + météo", "occasion relâchée, saison, météo relâchée",
  "occasion relâchée + météo", "occasion et météo relâchées",
] as const;
const BARREAUX_VETEMENTS = [
  "saison + occasion + météo", "météo relâchée", "occasion relâchée + météo", "occasion et météo relâchées",
] as const;

/** Exporté pour CreateLookScreen (filtre dur du picker manuel, brief design section 4). */
export function recentlyWorn(it: Item): boolean {
  return it.worn != null && it.worn <= 2;
}

function isDressy(occasion: OccasionKey, workMode: WorkMode = "Présentiel", dateContext: DateContext = "Verre"): boolean {
  return effectiveFormality(occasion, workMode, dateContext) >= 3;
}

/**
 * Probabilités d'inclusion des bijoux/accessoires facultatifs (recette
 * 19/08/2026) — jamais une obligation systématique, le contexte influence
 * leur pertinence (bijoux/accessoires habillés plus probables pour une
 * cérémonie). Le sac, lui, est devenu essentiel (recette 22/08/2026,
 * cf. l'appel à pick(["sac"], true) plus bas) et n'a donc plus de
 * probabilité ici.
 */
function accessoryProbabilities(occasion: OccasionKey, workMode: WorkMode): { bijou: number; accessoire: number } {
  if (occasion === "evenement_perso") return { bijou: 0.6, accessoire: 0.55 };
  if (occasion === "travail_formel" && workMode === "Présentiel") return { bijou: 0.35, accessoire: 0.3 };
  return { bijou: 0.35, accessoire: 0.3 };
}

/**
 * Probabilité d'inclure une veste/un blazer (correctif 21/08/2026, décidé —
 * option B, cf. OCCASION_STYLE_PREFS.entretien) : le seuil de formalité d'un
 * entretien reste business_casual, mais la tenue doit lire plus structurée
 * qu'une simple journée de bureau — la veste devient nettement plus probable
 * plutôt qu'un tirage à plat 30 %, jamais systématique pour autant.
 */
function vesteProbability(occasion: OccasionKey, workMode: WorkMode): number {
  if (occasion === "travail_formel" && workMode === "Entretien") return 0.65;
  return 0.3;
}

/** Tournure au génitif désignant le contexte du jour, pour la phrase d'explication de la recommandation. */
function occasionPhrase(occasion: OccasionKey, workMode: WorkMode, dateContext: DateContext): string {
  switch (occasion) {
    case "quotidien":
      return "ta journée";
    case "travail_formel":
      return workMode === "Télétravail" ? "ta journée en télétravail" : workMode === "Entretien" ? "ton rendez-vous important" : "ta journée au bureau";
    case "date":
      return dateContext === "Restaurant / date romantique"
        ? "ton dîner"
        : dateContext === "Soirée festive"
          ? "ta soirée"
          : "ton rendez-vous";
    case "soiree":
      return "ta soirée";
    case "sport":
      return "ta séance de sport";
    case "cocooning":
      return "ta journée cocooning";
    case "voyage":
      return "ton déplacement";
    case "evenement_perso":
      return "ta cérémonie";
    default:
      return "aujourd'hui";
  }
}

/** Qualificatif court associé à la température — deuxième "raison" de explainRecommendation ci-dessous. */
// « Confortable · Prévois une couche légère » (brief de rédaction du 05/10/2026, écran Tenue puis accueil) ; en minuscule ici comme
// les autres qualificatifs : l'accueil et l'écran Tenue y mettent la majuscule.
const QUALIFICATIF_12_19 = "confortable · Prévois une couche légère";

function weatherQualifier(t: number): string {
  if (t >= 27) return "légère et fraîche";
  if (t >= 20) return "légère et confortable";
  if (t >= 12) return QUALIFICATIF_12_19;
  return "chaude et enveloppante";
}

/**
 * Justification courte de la recommandation (brief design 22/08/2026,
 * remplace "Pensée pour ta journée et les X° prévus" par un format plus
 * direct et scannable : "X° aujourd'hui · qualificatif météo"), générée par
 * template — jamais d'IA, jamais de texte codé en dur indépendant du
 * contexte réel.
 *
 * Construite comme une liste de "raisons" jointes par " · " plutôt qu'une
 * phrase figée : architecture pensée pour accueillir plus tard d'autres
 * critères du moteur de recommandation (occasion, pièce mise en avant...)
 * en ajoutant simplement une entrée à `reasons`, sans revoir le format ni
 * les appelants (TenuesScreen, HomeScreen).
 */
/**
 * Le seul qualificatif météo, SANS la température (demandé le 23/09/2026 pour
 * l'écran Tenue : « pas la peine de répéter la température dans le flat lay
 * puisqu'elle est au-dessus »).
 *
 * Fonction séparée plutôt que modification de explainRecommendation, et c'est
 * le point important : la raison invoquée — la température est déjà affichée
 * juste au-dessus — est VRAIE sur l'écran Tenue, où la barre météo précède la
 * card, et FAUSSE sur l'accueil, où cette phrase est le seul endroit de la
 * page qui donne la température. Toucher à la fonction partagée l'aurait
 * effacée de l'accueil sans que personne ne le demande.
 */
export function outfitMoodPhrase(
  occasion: OccasionKey,
  workMode: WorkMode,
  dateContext: DateContext,
  temp: number | null | undefined
): string {
  if (temp == null || !Number.isFinite(temp)) {
    return `Pensée pour ${occasionPhrase(occasion, workMode, dateContext)}.`;
  }
  // SUPPRIMÉE LE 12/10/2026 (demandé : « supprime la phrase "Confortable · Prévois une couche légère" ») : de 12° à 19°, l'écran Tenue ne
  // dit plus rien ici (chaîne vide, que l'écran n'affiche pas). Les autres paliers restent ce qu'ils étaient. L'accueil garde son titre
  // (qualificatifLook, titreDuQualificatif), qui n'en reprend que le premier temps.
  // SUPPRIMÉE AUSSI SOUS 12° LE 30/10/2026 (signalé en capture : « chaude et enveloppante » sur une robe de soirée et une veste en
  // jean, « elle n'est pas pertinente ») : la phrase décrit la météo, pas la tenue, et la tenue ne la vérifie pas toujours.
  // PLUS AUCUN QUALIFICATIF MÉTÉO SUR L'ÉCRAN TENUE (30/10/2026, validé par la propriétaire) : « légère et confortable » et « légère et
  // fraîche » décrivaient la météo, pas la tenue, comme les deux paliers retirés avant eux (historique ci-dessus). La température
  // connue, l'écran ne dit rien ici ; sans elle, la phrase d'occasion ci-dessus reste. L'accueil garde son titre (qualificatifLook).
  return "";
}

/**
 * LE TITRE DE LA CARD « LOOK DU JOUR » DE L'ACCUEIL (28/09/2026, refonte
 * du hero : « Ta tenue est prête » ressemblait à un message système). Même
 * tournure que la phrase d'explication — occasionPhrase, donc le même
 * contexte réel : « Une silhouette pensée pour ta journée au bureau. »,
 * « … pour ton dîner. », « … pour ta sortie. » — jamais « bureau » écrit en
 * dur.
 */
export function titreLookDuJour(occasion: OccasionKey, workMode: WorkMode, dateContext: DateContext): string {
  return `Une silhouette pensée pour ${occasionPhrase(occasion, workMode, dateContext)}.`;
}

/** Le sous-titre du hero de l'accueil (polish du 07/10/2026) : la phrase de titreLookDuJour, sans « Une silhouette » — « Pensée pour ta journée au bureau. » */
export function sousTitreLookDuJour(occasion: OccasionKey, workMode: WorkMode, dateContext: DateContext): string {
  return `Pensée pour ${occasionPhrase(occasion, workMode, dateContext)}.`;
}

/** Catégories qui font d'une pièce la couche de dessus d'une tenue. */
const COUCHE_DE_DESSUS: CategoryKey[] = ["veste", "manteau"];

/**
 * Le qualificatif sous ce titre, en phrase (majuscule, point). Celui de la
 * météo (weatherQualifier), sauf une tournure : entre 12° et 19°, « une
 * couche en plus si besoin » présentait comme une option la veste que la
 * tenue CONTIENT déjà (signalé le 28/09/2026). Quand une veste ou un manteau
 * fait partie du look, la tenue se dit « confortable et structurée » ; sans
 * couche de dessus, le conseil reste. Aucune donnée métier nouvelle : la
 * catégorie des pièces affichées suffit. Sans température connue, rien — le
 * titre porte déjà l'occasion.
 */
export function qualificatifLook(temp: number | null | undefined, pieces: Pick<Item, "cat">[]): string | null {
  if (temp == null || !Number.isFinite(temp)) return null;
  const t = Math.round(temp);
  const avecDessus = pieces.some((p) => COUCHE_DE_DESSUS.includes(p.cat));
  const q = t >= 12 && t < 20 && avecDessus ? "confortable et structurée" : weatherQualifier(t);
  return q.charAt(0).toUpperCase() + q.slice(1) + ".";
}

/**
 * Le TITRE du hero de l'accueil, tiré du qualificatif (08/10/2026, signalé en capture : « Confortable · Prévois une couche
 * légère » occupait cinq lignes). Le qualificatif de 12° à 19° porte un conseil après « · » ; le titre n'est que le premier
 * temps — « Confortable » — et se coupe en deux au « et » (« Légère / et confortable »). Le conseil n'est pas un titre : il
 * reste sur l'écran Tenue.
 */
export function titreDuQualificatif(qualificatif: string): { a: string; b: string } {
  const premier = qualificatif.replace(/\.$/, "").split(" · ")[0].trim();
  const mots = premier.split(" et ");
  const a = mots[0].charAt(0).toUpperCase() + mots[0].slice(1);
  return { a, b: mots.length > 1 ? `et ${mots.slice(1).join(" et ")}` : "" };
}

export function explainRecommendation(
  occasion: OccasionKey,
  workMode: WorkMode,
  dateContext: DateContext,
  temp: number | null | undefined
): string {
  if (temp == null || !Number.isFinite(temp)) {
    return `Pensée pour ${occasionPhrase(occasion, workMode, dateContext)}.`;
  }
  const t = Math.round(temp);
  const reasons = [`${t}° aujourd'hui`, weatherQualifier(t)];
  return reasons.join(" · ");
}

/**
 * UNE ROBE DE VOYAGE (R-S33, 03/12/2026, arbitré : « Robe ≤ 1 seulement »). Décontractée (formalité ≤ 1, pas en denim, comme R-S19), et
 * qui ne laisse ni les épaules ni les bras nus par temps frais (à SEUIL_SANS_EXTERIEUR ou en dessous) : manches courtes ou sans, ou
 * une coupe épaules dénudées, bardot, bustier, dos nu écrite dans le nom ou le type. Une robe pull ou une robe t-shirt à manches
 * longues le reste. ARBITRAGE ÉDITORIAL instruit sur l'occasion Voyage seulement.
 */
/**
 * UN HAUT QUI LAISSE LES BRAS NUS (R-S34) : manches courtes ou sans (brasNus) ; manches inconnues, un t-shirt, un débardeur ou un top
 * à bretelles au nom — sauf « manches longues » écrit dans le nom.
 */
export function hautBrasNus(it: Item): boolean {
  if (it.manches) return brasNus(it);
  const nom = `${it.name} ${it.subtype ?? ""}`;
  return !/manches? longues?/i.test(nom) && /t-shirt|tee-shirt|tee shirt|débardeur|bretelles|caraco/i.test(nom);
}

const COUPE_EPAULES_NUES = /[ée]paules? d[ée]nud[ée]es?|bardot|bustier|dos nu|off[- ]shoulder/i;
export function robeDeVoyage(it: Item, temp: number): boolean {
  if (it.cat !== "robe") return true;
  if (formalityOf(it) > 1 || estDenim(it)) return false;
  if (temp > SEUIL_SANS_EXTERIEUR) return true;
  return !brasNus(it) && !COUPE_EPAULES_NUES.test(`${it.name} ${it.subtype ?? ""}`);
}

/**
 * Une occasion explicitement déclarée sur une pièce (dressing réel,
 * AddScreen) exclut réellement — c'est un signal fiable, contrairement à
 * l'ancien filtre par mots-clés du nom/couleur retiré le 19/08/2026 (audit
 * moteur : produisait des associations accidentelles, ex. un pantalon noir
 * retenu pour "Sortie" uniquement parce que "noir" matchait la regex,
 * excluant à tort une jupe ou un jean de formalité identique). Sans
 * déclaration explicite, aucune restriction — laisse la formalité (R-B3)
 * décider seule.
 */
export function declaredOccasionOk(it: Item, occ: OccasionKey): boolean {
  // Des baskets pour un trajet (14/10/2026, demandé : « pour le voyage on privilégie des baskets ») : éligibles en Voyage quelles que
  // soient les occasions déclarées — l'app leur pré-suggérait « Quotidien » et « Sport » seulement, et les écartait de tous les trajets.
  if (occ === "voyage" && it.cat === "chaussures" && (it.shoeType === "Baskets" || formalityOf(it) === 0)) return true;
  // Des chaussons pour le télétravail (02/12/2026, signalé : « pourquoi j'ai bien les chaussons dans cocooning et pas dans télétravail ? ») :
  // des chaussures d'intérieur qui ne déclarent que « Cocooning » étaient écartées de l'occasion Travail, donc du télétravail, seul cas où
  // elles y vont. Éligibles pour le travail quelles que soient les occasions déclarées : au bureau, R-B13 les écarte de toute façon.
  if (occ === "travail_formel" && it.cat === "chaussures" && it.shoeType === "Chaussures d'intérieur") return true;
  return !it.occasion || !it.occasion.length || it.occasion.includes(occ);
}

/**
 * Resserre un pool de candidats pour qu'ils s'accordent avec les pièces déjà
 * retenues : couleur (au plus une teinte affirmée par tenue), formalité
 * (écart limité avec les pièces déjà choisies, esprit R-B2), coupe (évite le
 * double ajusté/double oversize haut+bas, esprit R-B4), puis style —
 * chaque critère ne s'applique que s'il laisse au moins une option, jamais
 * de blocage total pour une pièce essentielle.
 */
/** R-S15 — poids d'anti-répétition (jamais un filtre dur, cf. harmonize ci-dessous). */
function repetitionWeight(it: Item): number {
  if (!CLOTHING_CATS.includes(it.cat) || it.worn == null) return 0;
  if (it.worn <= 1) return 3;
  if (it.worn <= 3) return 2;
  if (it.worn <= 14) return 1;
  return 0;
}

function harmonize(candidates: Item[], chosen: Item[], essential = true, accords = true): Item[] {
  if (candidates.length <= 1) return candidates;
  let pool = candidates;

  // R-S15 (correctif 20/08/2026) : l'anti-répétition n'écarte plus aucune
  // pièce ici — toutes les pièces éligibles restent candidates, la
  // préférence pour les moins récemment portées s'exprime uniquement comme
  // une pondération dans le tirage aléatoire final (cf. rand()). L'ancienne
  // version filtrait déjà le pool au palier le plus frais présent : dans un
  // catalogue où `worn` ne change jamais en dehors d'un vrai "portée
  // aujourd'hui", ça revenait à une exclusion permanente de toute pièce
  // moins fraîche qu'au moins une autre de la même catégorie, jamais une
  // vraie préférence "molle".
  if (!chosen.length) return pool;

  // Couleur — au plus une teinte affirmée par tenue. Le bijou est un petit
  // accent métallique (or/argent) : il ne doit pas consommer à lui seul le
  // budget « une couleur affirmée par tenue ».
  const colorRelevant = chosen.filter((i) => i.cat !== "bijou");
  const accentPiece = colorRelevant.find((i) => !isNeutralColor(i.color));
  if (accentPiece) {
    const neutrals = pool.filter((i) => isNeutralColor(i.color));
    // LES ACCORDS À LA WADA (12/11/2026, accordsCouleurs.ts) : une AUTRE couleur reste candidate si, avec celles déjà choisies, elle
    // forme un accord — des tons rompus, au plus une couleur franche, un vrai écart de clarté, trois couleurs au plus. Les neutres
    // restent candidats à côté d'elle : l'accord est une possibilité de plus, jamais une obligation.
    const accordees = accords
      ? pool.filter((i) => i.cat !== "bijou" && !isNeutralColor(i.color) && i.color !== accentPiece.color && formeUnAccord([...colorRelevant, i]))
      : [];
    if (neutrals.length || accordees.length) {
      pool = [...neutrals, ...accordees];
    } else {
      // Aucune option neutre ici (ex. accessoires souvent tous colorés) :
      // on reprend la même teinte affirmée plutôt que d'en ajouter une autre.
      const echo = pool.filter((i) => i.color === accentPiece.color);
      if (echo.length) pool = echo;
      // Sinon, pour une pièce facultative on préfère l'omettre plutôt que
      // jurer avec la couleur déjà choisie ; les pièces essentielles, elles,
      // ne doivent jamais se retrouver bloquées à zéro option.
      else if (!essential) pool = [];
    }
  }
  if (!pool.length) return pool;

  // Formalité — écart limité avec la formalité moyenne déjà choisie (R-B2).
  if (pool.length > 1) {
    const formalities = chosen.map(formalityOf);
    const avg = formalities.reduce((a, b) => a + b, 0) / formalities.length;
    const close = pool.filter((i) => Math.abs(formalityOf(i) - avg) <= 2);
    if (close.length) pool = close;
  }

  // Coupe — évite un double ajusté ou double oversize sur haut+bas (R-B4).
  if (pool.length > 1) {
    const anchor = chosen.find((i) => TOP_OR_BOTTOM_CATS.includes(i.cat));
    if (anchor) {
      const anchorCoupe = coupeOf(anchor);
      if (anchorCoupe !== "regular") {
        const nonClashing = pool.filter(
          (i) => !(TOP_OR_BOTTOM_CATS.includes(i.cat) && coupeOf(i) === anchorCoupe)
        );
        if (nonClashing.length) pool = nonClashing;
      }
    }
  }

  // Correctif 19/08/2026 (audit moteur) : bestStyleFor() réduit une pièce à
  // un seul style deviné par mots-clés du nom (premier match dans un ordre
  // fixe) — une jupe est toujours "Romantique" (mot-clé "jupe"), jamais
  // compatible avec un t-shirt toujours "Minimaliste" (mot-clé "t-shirt"),
  // même à formalité et couleur identiques. Ce narrowing n'est fiable que
  // lorsque les pièces ont un style_tags explicitement déclaré (donnée
  // structurée, jamais une supposition) ; sans cette déclaration sur
  // l'ancre, on ne filtre plus par style plutôt que de risquer une
  // exclusion arbitraire.
  // Correctif 22/08/2026 : symétrique côté candidat — une pièce réelle du
  // dressing n'a jamais de style_tags déclaré (seul le catalogue en a),
  // donc l'ancien `i.styleTags && ...` l'excluait purement et simplement dès
  // qu'une ancre stylée était déjà choisie, alors qu'on ignore justement son
  // style. On ne filtre plus que les candidats dont le style_tags déclaré
  // s'oppose explicitement à celui de l'ancre ; une pièce sans déclaration
  // reste toujours candidate.
  const anchor = chosen[0];
  if (anchor.styleTags && anchor.styleTags.length) {
    const styleMatches = pool.filter(
      (i) => !i.styleTags || !i.styleTags.length || i.styleTags.some((s) => anchor.styleTags!.includes(s))
    );
    if (styleMatches.length) pool = styleMatches;
  }
  return pool;
}

/**
 * Tirage aléatoire pondéré (R-S15, correctif 20/08/2026) — préfère les
 * pièces les moins récemment portées SANS jamais réduire à zéro la chance
 * d'une pièce plus récente : poids 4 pour le palier le plus frais, jusqu'à
 * 1 pour le palier le plus récent (jamais 0). Remplace l'ancien filtrage en
 * dur de harmonize(), qui excluait purement et simplement toute pièce non
 * maximale en fraîcheur dès qu'une alternative plus fraîche co-existait.
 */
function rand(items: Item[]): Item | null {
  if (!items.length) return null;
  if (items.length === 1) return items[0];
  const weights = items.map((i) => 4 - repetitionWeight(i));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

export interface GeneratedOutfit {
  ids: number[];
  /** Catégories essentielles totalement absentes du pool (pas seulement de ce tirage). "bas" regroupe pantalon/jean/short. "chaud" (R-B18) : une pièce présente est sous son meteo_min_temp et aucun calque compatible n'a été trouvé pour compenser. */
  missingCats: (CategoryKey | "bas" | "chaud")[];
  /**
   * Au moins une catégorie de cette tenue a été servie par un barreau qui
   * abandonne l'occasion déclarée sur les pièces. Dit à l'écran, jamais tu :
   * c'est ce silence qui a fait passer une robe habillée pour une tenue de
   * Cocooning le 22/09/2026.
   */
  occasionRelachee: boolean;
}

/**
 * Génère une tenue depuis le pool actif (dressing réel, ou capsule par
 * défaut tant qu'il est vide).
 * Pipeline de filtrage (ordre imposé) : saison (a) → anti-répétition ≤2j
 * sur haut/bas/jupe/robe/combinaison/manteau/pull (b, R-B7) → occasion (c).
 * Si le pool résultant est trop restreint (< 4 pièces), on relâche dans
 * l'ordre inverse : d'abord l'occasion, puis l'anti-répétition, la saison
 * en tout dernier recours. Les baskets sont ensuite reléguées si l'occasion
 * est habillée (R-B6), et les pièces choisies pour s'accorder entre elles
 * (couleur, formalité, coupe, style).
 */
export function generateOutfit(
  poolBrut: Item[],
  weather: Weather,
  occasion: OccasionKey,
  workMode: WorkMode = "Présentiel",
  dateContext: DateContext = "Verre",
  preferredHexes: string[] = [],
  /** Genre du profil — la compensation robe/jupe/short trop fraîche par un collant (cf. plus bas) est un usage féminin, jamais proposée pour un profil homme. */
  gender: "femme" | "homme" | null = null,
  /** Palier de formalité explicite — remplace la déduction occasion/sous-contexte quand fourni (cf. generateOutfitWithFallback, repli progressif de formalité). */
  formalityOverride?: number,
  /**
   * Pièce imposée par l'appelant, exemptée de la seule priorité au réel de
   * pick() (correctif 26/08/2026, cf. son commentaire). Uniquement renseigné
   * par getOutfitsForItem : la tenue du jour n'a pas de pièce imposée et son
   * comportement est strictement inchangé. N'accorde aucun autre privilège —
   * la pièce reste soumise à toutes les règles dures (R-B3, R-B6, R-B11...)
   * et n'est jamais forcée dans la tenue, seulement rendue tirable.
   */
  pinnedId?: number,
  /**
   * Saison de la capsule dont `pool` est issu, quand il en existe une
   * (correctif 29/08/2026, défaut démontré). Le référentiel SAISONNIER vient
   * alors de la capsule, jamais de la température : `representativeWeatherFor`
   * dérive son bucket de la température (16 °C au printemps -> "Automne /
   * Hiver" via weatherSeasonBucket, seuil 20), tandis que la capsule Printemps
   * est bâtie sur "Printemps / Été" (capsuleSeasonBucket). Le filtre ci-dessous
   * écartait donc 20,4 % de la capsule de printemps, pour les dix occasions.
   *
   * La météo continue de gouverner tout le reste — température, bornes
   * meteo_min_temp/meteo_max_temp, pluie, soleil : une pièce de la bonne
   * saison mais hors de ses bornes thermiques reste exclue. Non renseigné,
   * le comportement météo d'origine est strictement conservé (tenue du jour).
   */
  capsuleSeason?: CapsuleSeason | null,
  /** Leviers de mesure — inertes par défaut, cf. LeviersMesure. */
  leviers?: LeviersMesure,
  /**
   * Colorimétrie du profil (30/09/2026, colorimetrieMoteur.ts) : près du
   * visage, les couleurs de la saison sont préférées et celles « avec
   * modération » évitées quand une alternative existe. Non renseignée, le
   * tirage est STRICTEMENT celui d'avant — c'est aussi le bras « avant »
   * des mesures (AGENTS.md).
   */
  colorimetrie?: ColorimetrieMoteur | null,
  /** Soirée « habillée » (occasions.ts) : les règles de l'ancienne « Sortie festive » s'appliquent à ce tirage, à tout palier de formalité. */
  soireeHabillee = false,
  /**
   * UNE FÊTE EN INTÉRIEUR (11/12/2026, ARBITRAGE ÉDITORIAL de la propriétaire : « les sandales, si noires, peuvent être compatibles avec
   * une tenue de fêtes en intérieur comme les fêtes de fin d'année »). Passé par l'édition fêtes pour ses soirées (repas de Noël,
   * réveillon, soirée de fêtes), jamais par la tenue du jour : des sandales à talons noires y échappent à la saison (même déclarée au
   * dressing) et au seuil de 15° (R-B22). Limité à ce type et à cette couleur.
   */
  interieurFestif = false
): GeneratedOutfit {
  const colo = colorimetrie ?? null;
  // L'harmonisation de CETTE tenue, accords à la Wada compris sauf sous le levier de mesure (accordsCouleurs.ts).
  const harmoniser = (c: Item[], ch: Item[], essential = true) => harmonize(c, ch, essential, !leviers?.sansAccordsWada);
  // La soirée « habillée » (08/10/2026, occasions.ts) : l'ancienne « Sortie festive » n'est plus une occasion, c'est un niveau d'habillage
  // de la soirée, déduit de son contexte. Ses règles (talons préférés, pas de chemise, sandales à talons de fête) suivent la DEMANDE, pas le
  // palier de formalité retenu : comme avant pour « festive », elles restent actives quand la formalité replie vers 3 ou 1.
  const soireeHabilleeTirage = occasion === "soiree" && soireeHabillee;
  // Référentiel saisonnier : celui de la capsule quand il est connu, sinon
  // celui que la météo porte (tenue du jour sous météo réelle, inchangée).
  // Quatre saisons d'une pièce croisées avec celles du jour quand elle les
  // porte (27/09/2026, estDeSaison) ; sinon la règle d'origine, à l'identique.
  const contexteSaison = capsuleSeason ? contexteCapsule(capsuleSeason) : weather;
  // Sandales à talons de fête en automne (01/10/2026, demandé : « pour une
  // cérémonie ou une soirée festive tu peux proposer des sandales à talons
  // même en automne »). Exemption de SAISON pour cette seule chaussure et ces
  // deux seules occasions ; la température (meteo_min_temp), la pluie (R-B21)
  // et le reste de la tenue restent soumis aux règles habituelles.
  const automne = Boolean(contexteSaison.saisons?.includes("Automne"));
  // LA SAISON DÉCLARÉE D'UNE PIÈCE DU DRESSING EST UNE RÈGLE DURE (08/10/2026, signalé : « il faut aussi et surtout tenir compte de la
  // saison déclarée pour une pièce de dressing, ici j'avais déclaré que les sandales étaient pour l'été »). Une pièce que l'utilisatrice a
  // elle-même rangée dans d'autres saisons que celles du jour n'entre jamais dans le tirage : ni par l'exemption des sandales de fête,
  // ni par le repli « hors saison » d'une catégorie essentielle (poolFor), ni par le pool entier quand moins de quatre pièces sont de
  // saison. Sans chaussures de saison, la tenue n'a pas de chaussures — mieux que des sandales par 11°. Les pièces du CATALOGUE gardent
  // ces replis : personne n'y a déclaré de saison. La pièce imposée par l'appelant (pinnedId) reste tirable.
  // L'UNIVERS DU PROFIL D'ABORD (12/11/2026, univers.ts) : une pièce du catalogue taguée pour l'autre univers ne fait jamais partie du
  // tirage, quel que soit le pool reçu (capsule, valise, idées, suggestions) — aucun score ne la rattrape. Seule la pièce imposée par
  // l'appelant (pinnedId, la pièce que la personne a ouverte) reste tirable.
  const poolUnivers = poolBrut.filter((i) => i.id === pinnedId || estDansLUnivers(i, gender));
  const sandaleNoireFestive = (i: Item): boolean => interieurFestif && estSandaleNoireAtalons(i);
  const pool = leviers?.saisonDeclareeRelachee
    ? poolUnivers
    : poolUnivers.filter((i) => isCatalogId(i.id) || i.id === pinnedId || estDeSaison(i, contexteSaison) || sandaleNoireFestive(i));
  const sandaleDeFete = (i: Item): boolean =>
    !leviers?.sansSandalesDeFeteEnAutomne &&
    automne &&
    (soireeHabilleeTirage || occasion === "evenement_perso") &&
    i.cat === "chaussures" &&
    i.shoeType === "Sandales à talons";
  const seasonPool = pool.filter((i) => estDeSaison(i, contexteSaison) || sandaleDeFete(i) || sandaleNoireFestive(i));
  const seasonBase = seasonPool.length >= 4 ? seasonPool : pool;

  // R-S15 — l'anti-répétition n'exclut plus jamais une pièce du pool en
  // amont (ancien comportement R-B7, reclassé le 13/08/2026) : c'est
  // désormais harmonize() qui la préfère sans jamais bloquer une catégorie,
  // cf. plus bas.

  // Compatibilité catégorie × occasion (R-B11 Sport, R-B12/R-B13 Cocooning ↔
  // chaussures d'intérieur) — jamais relâchée, même si le pool résultant est
  // restreint ; appliquée à toute source de pool, y compris aux catégories
  // qui bypassent par ailleurs le simple filtre heuristique d'occasion (chaussures/sac).
  const hardCategoryFilter = (items: Item[], minFormalityOverride?: number): Item[] => {
    let r = applySportCocooningFilter(items, occasion, workMode, leviers?.vesteEnTeletravail);
    // R-B18 — aucun accessoire n'a de fonction en Télétravail (bijou/sac déjà
    // couverts ailleurs ; concerne ceinture, foulard, lunettes...).
    if (occasion === "travail_formel" && workMode === "Télétravail") {
      r = r.filter((i) => i.cat !== "accessoire");
    }
    // R-B3 — filtrage dur (section 1 du moteur de règles) : un vêtement dont
    // la formalité est sous le minimum requis par l'occasion est exclu, pas
    // seulement signalé après coup. Limité aux catégories vêtement
    // (CLOTHING_CATS) — chaussures/sacs/accessoires ont leurs propres règles
    // dédiées (R-B6, R-B11...), ne pas les y soumettre casserait par exemple
    // les baskets pour Quotidien (formalité 0 < minimum 1) alors qu'elles y
    // sont explicitement adaptées.
    // Correctif 19/08/2026 : le haut (TOP_LAYER_CATS) échappe à ce plancher
    // strict — sa formalité peut être compensée par une veste structurée
    // (ex. "t-shirt + blazer" = tenue bureau valide), décidé plus bas dans
    // generateOutfit. Le bas, lui, reste soumis au plancher plein : aucune
    // veste ne rend un jogging adapté au bureau.
    // Correctif 21/08/2026 (signalé : "T-shirt technique / Débardeur sport"
    // proposé hors sport) : l'exemption ne couvre plus la formalité 0
    // ("sport") — un haut purement technique n'est jamais "compensé" par une
    // veste, contrairement à un t-shirt basique (formalité >= 1) qui reste
    // exempté comme avant. Hors occasion Sport, un haut formalité 0 repasse
    // donc par le plancher plein comme n'importe quel autre vêtement.
    // Correctif 23/08/2026 (signalé : combinaison en coton explicitement
    // déclarée "Travail / Bureau" par l'utilisatrice, toujours exclue de
    // cette occasion) — une pièce réelle du dressing n'a pas de
    // niveauFormalite déclaré (seul le catalogue en a) : formalityOf() le
    // devine alors par mots-clés du nom (attributes.ts), une heuristique
    // forcément grossière qui ne reconnaît par exemple aucune "combinaison"
    // comme habillée. Dès qu'elle sous-estime la formalité réelle, ce
    // plancher contredisait silencieusement une occasion pourtant choisie
    // explicitement par l'utilisatrice sur cette pièce (AddScreen) — alors
    // que declaredOccasionOk (plus haut) traite déjà cette même déclaration
    // comme un signal fiable qui prime sur toute déduction. Par symétrie,
    // une occasion explicitement déclarée sur la pièce l'exempte aussi du
    // plancher de formalité pour cette occasion précise : la déduction ne
    // reprend la main que pour les pièces qui n'ont rien déclaré.
    if (occasion !== "all") {
      const minFormality = minFormalityOverride ?? effectiveFormality(occasion, workMode, dateContext);
      r = r.filter(
        (i) =>
          !CLOTHING_CATS.includes(i.cat) ||
          (!leviers?.sansManteauParLeFroid && manteauHorsPlancher(i, minFormality >= 3)) ||
          Boolean(i.occasion && i.occasion.includes(occasion)) ||
          (TOP_LAYER_CATS.includes(i.cat) && formalityOf(i) > 0) ||
          formalityOf(i) >= minFormality
      );
    }
    // R-B6 — les baskets ne sont jamais éligibles dès que l'occasion demande
    // au moins business_casual (habillée), quelle que soit la disponibilité
    // d'alternatives.
    if (isDressy(occasion, workMode, dateContext)) {
      r = r.filter((i) => i.cat !== "chaussures" || i.shoeType !== "Baskets");
    }
    // R-B15 — une pièce qui ne se justifie que par temps ensoleillé (ex.
    // lunettes de soleil) n'est jamais suggérée hors météo ensoleillée, dans
    // le pool des suggestions automatiques (Tenue du jour, capsules) — ne
    // s'applique pas au picker manuel de l'écran Création de looks (qui ne
    // passe pas par hardCategoryFilter).
    if (!isSunny(weather)) {
      r = r.filter((i) => !necessiteLeSoleil(i));
    }
    // R-B20 (25/08/2026, signalé) — un short (capsule ou dressing réel,
    // jamais de distinction de source) n'est jamais proposé dans la tenue
    // recommandée à 22°C ou moins, quelle que soit sa propre plage
    // meteo_min_temp/meteo_max_temp déclarée (souvent absente pour une
    // pièce du dressing réel, cf. dressing.ts) — règle de catégorie dure,
    // jamais relâchée, symétrique de R-B15/R-B6 ci-dessus.
    if (weather.temp <= 22) {
      r = r.filter((i) => i.cat !== "short");
    }
    // R-B21 (25/08/2026, signalé ; élargie le 30/09/2026) — chaussures
    // ouvertes (CHAUSSURES_OUVERTES) jamais proposées sous la pluie ou la
    // neige (isRainy), capsule ou dressing réel (jamais de distinction de
    // source) : on privilégie les chaussures fermées. Règle de
    // catégorie dure, jamais relâchée — contrairement à R-B16 ci-dessus
    // (préférence molle sur les vestes/manteaux résistants à la pluie),
    // qui ne s'applique elle-même qu'à défaut d'alternative.
    if (isRainy(weather)) {
      r = r.filter((i) => i.cat !== "chaussures" || !i.shoeType || !CHAUSSURES_OUVERTES.includes(i.shoeType));
    }
    // R-B22 (08/10/2026) — chaussures d'été jamais proposées sous 15°, dressing réel compris. Règle de catégorie dure, jamais relâchée.
    if (weather.temp < SEUIL_CHAUSSURES_D_ETE && !leviers?.sansFiltreChaussuresDEte) {
      r = r.filter((i) => !estChaussureDEte(i) || sandaleNoireFestive(i));
    }
    // R-B23 (14/10/2026) — pas de sac à dos en Soirée, Rendez-vous, Cérémonie, dressing réel compris. Jamais relâchée.
    if (OCCASIONS_SANS_SAC_A_DOS.includes(occasion)) {
      r = r.filter((i) => !estSacADos(i));
    }
    return r;
  };

  // Occasion explicitement déclarée sur la pièce (correctif 19/08/2026,
  // remplace l'ancien filtre par mots-clés — cf. déclarations plus haut).
  //
  // Sortie de hardCategoryFilter (correctif 26/08/2026, signalé : "Voyage /
  // Déplacement" systématiquement vide alors que sa formalité est la plus
  // basse), exactement comme applyTempFilter plus bas et pour la même raison :
  // ce filtre pouvait vider une catégorie essentielle sans aucun repli.
  // OCCASIONS_DEFAULT_BY_CAT (attributes.ts) ne propose jamais voyage,
  // entretien ni festive, et saveItem persiste cette suggestion automatique
  // telle quelle — toute pièce réelle se retrouve donc déclarée sur d'autres
  // occasions et exclue de ces trois-là, sans que l'utilisatrice n'ait rien
  // choisi. Compléter la table des défauts ne suffirait pas et se paierait
  // ailleurs : une occasion déclarée exempte aussi la pièce du plancher de
  // formalité (cf. R-B3 ci-dessus), donc y ajouter "entretien" rendrait au
  // passage n'importe quel t-shirt éligible à un entretien. Le repli ci-
  // dessous corrige la cause commune sans toucher à cette sémantique, et
  // couvre du même coup une liste restrictive réellement choisie à la main.
  const applyDeclaredOccasionFilter = (items: Item[]): Item[] =>
    occasion === "all" ? items : items.filter((i) => declaredOccasionOk(i, occasion));

  // Plage de température (meteo_min_temp/meteo_max_temp, source
  // vestiaire_universel) — une pièce n'est jamais suggérée si la météo du
  // jour sort de sa plage déclarée. Toutes catégories (contrairement à
  // R-B3, limitée au vêtement) : un manteau d'hiver ou une écharpe n'ont
  // pas plus leur place par forte chaleur qu'un haut trop léger par temps
  // froid. Sans valeur déclarée, jamais filtré sur ce critère. Sortie de
  // hardCategoryFilter (correctif 21/08/2026, signalé : tenues générées sans
  // aucun bas) pour pouvoir être retirée en dernier recours par poolFor —
  // contrairement aux autres filtres de cette fonction, celui-ci pouvait
  // vider une catégorie entière (ex. aucun bas de la capsule Été ne
  // supportant 15°) sans jamais aucun repli, contrairement à l'esprit
  // "jamais de blocage total pour une pièce essentielle" appliqué partout
  // ailleurs dans ce fichier (harmonize, R-S10, R-B16...).
  // R-B18 (nouveau 21/08/2026, précisé : seuil chemise 20°C — "en-dessous
  // de cette température, on ajoute une pièce calque dessus") : haut/pull/
  // robe ne sont plus jamais exclus pour être sous leur propre
  // meteo_min_temp — ils restent éligibles à toute température, la
  // compensation par un calque (plus bas dans generateOutfit) prend le
  // relais plutôt qu'une exclusion silencieuse. Sans cette exemption, une
  // chemise avec un seuil (20°) disparaîtrait purement et simplement du
  // pool sous ce seuil au lieu de rester proposée avec un calque —
  // contraire à l'objectif même de R-B18. Le plafond haute température
  // (meteo_max_temp) reste appliqué normalement à ces catégories : un pull
  // épais n'a pas sa place en pleine canicule.
  // Correctif 26/08/2026 (signalé sur la capsule Glamour Automne) : jupe et
  // short rejoignent la liste. La compensation par un collant existait déjà
  // plus bas (R-B19 : `b.cat === "jupe"` sous son meteo_min_temp, puis
  // `b.cat === "short"` hors Été), mais elle ne pouvait jamais se
  // déclencher — applyTempFilter retirait la jupe du pool avant même que le
  // bas soit tiré, rendant ces deux lignes inertes. Une mini-jupe à seuil
  // 16° disparaissait donc purement et simplement à 14° au lieu d'être
  // proposée avec des collants, exactement ce que R-B19 est censée éviter.
  // Même raisonnement que pour haut/pull/robe : jamais d'exclusion
  // silencieuse quand une autre pièce peut compenser. Le plafond
  // meteo_max_temp reste appliqué normalement.
  const applyTempFilter = (items: Item[]): Item[] =>
    items.filter((i) => {
      if (i.meteoMinTemp != null && weather.temp < i.meteoMinTemp && !TEMP_COMPENSATED_CATS.includes(i.cat)) return false;
      if (i.meteoMaxTemp != null && weather.temp > i.meteoMaxTemp) return false;
      if (!leviers?.sansPlafondExterieur && exterieurTropChaud(i, weather.temp)) return false;
      return true;
    });

  // Règles dures (R-B3/R-B6/R-B11...) — jamais relâchées, appliquées une
  // bonne fois pour toutes sur la base anti-répétition/saison.
  // formalityOverride propagé jusqu'au filtre dur (correctif 26/08/2026,
  // signalé : occasions restant vides sans que baisser la formalité n'y
  // change rien) — hardCategoryFilter acceptait ce paramètre depuis
  // toujours, mais aucun appelant ne le passait : R-B3 retombait donc
  // systématiquement sur effectiveFormality(occasion), y compris pendant le
  // repli progressif de FORMALITY_FALLBACK_CHAIN et pendant la sonde à
  // formalité 0 de generateOutfitWithFallback. Le repli était donc inerte
  // pour tout ce que R-B3 filtre (le bas au premier chef, le haut étant
  // exempté par ailleurs), et la sonde diagnostiquait "no_match" là où la
  // cause réelle était bien "formality_gap". Les paliers restent tentés dans
  // l'ordre, du plus formel au moins formel : une tenue qui passait déjà au
  // palier demandé est inchangée, seul le repli devient réellement effectif.
  const hardBaseNoOcc = hardCategoryFilter(seasonBase, formalityOverride);
  const hardBaseNoTemp = applyDeclaredOccasionFilter(hardBaseNoOcc);
  const hardBaseVoyageSansSport = applyTempFilter(hardBaseNoTemp);
  // R-S26 (01/11/2026, arbitré par la propriétaire, option A : « tu tentes en priorité le haut et le bas confortable. Si pas de haut
  // ni de bas tu pousses une tenue de sport ») — en Voyage, quand aucun haut ET aucun bas ne sont admis pour le voyage, les hauts et
  // les bas de sport (vetementDeSport) le deviennent : la tenue de sport passe avant la robe ou la combinaison. Ils gardent toutes les
  // règles dures (saison, météo, catégorie) ; seuls le plancher de formalité et l'occasion déclarée (souvent « Sport » seul) cèdent.
  // Secours seulement : un haut et un bas de voyage existent-ils, rien ne change (Court trajet comme Longue distance).
  const hardBase = (() => {
    if (occasion !== "voyage" || leviers?.sansSportEnVoyage) return hardBaseVoyageSansSport;
    const a = (cats: readonly CategoryKey[]) => hardBaseVoyageSansSport.some((i) => cats.includes(i.cat));
    if (a(["haut"]) && a(BOTTOMS)) return hardBaseVoyageSansSport;
    const sport = applyTempFilter(hardCategoryFilter(seasonBase, 0)).filter(
      (i) => (TOP_LAYER_CATS.includes(i.cat) || BOTTOMS.includes(i.cat)) && vetementDeSport(i) && !hardBaseVoyageSansSport.includes(i)
    );
    const hautPossible = a(["haut"]) || sport.some((i) => i.cat === "haut");
    const basPossible = a(BOTTOMS) || sport.some((i) => BOTTOMS.includes(i.cat));
    return hautPossible && basPossible ? [...hardBaseVoyageSansSport, ...sport] : hardBaseVoyageSansSport;
  })();
  // Dernier barreau du repli de poolFor — règles dures et météo appliquées,
  // seule l'occasion déclarée est relâchée.
  const hardBaseNoOccWithTemp = applyTempFilter(hardBaseNoOcc);
  /**
   * Ce que « relâcher la météo » signifie sur les barreaux qui l'abandonnent :
   * le `min` cède, jamais le `max` (arbitré le 15/09/2026, cf.
   * `replMeteoRelacheMax`, qui rétablit l'ancien comportement pour les audits).
   */
  const relacheMeteo = (items: Item[]): Item[] =>
    leviers?.replMeteoRelacheMax
      ? items
      : items.filter(
          (i) => (i.meteoMaxTemp == null || weather.temp <= i.meteoMaxTemp) && (leviers?.sansPlafondExterieur || !exterieurTropChaud(i, weather.temp))
        );
  const hardBaseMeteoRelachee = relacheMeteo(hardBaseNoTemp);
  const hardBaseNoOccMeteoRelachee = relacheMeteo(hardBaseNoOcc);

  // Chaussures/sacs/bijoux/accessoires restent toujours éligibles vis-à-vis du
  // filtrage d'occasion — conçus pour être reportés souvent, contrairement
  // aux vêtements filtrés plus strictement ci-dessous. Les règles dures
  // s'appliquent en revanche toujours, via hardCategoryFilter.
  //
  // Correctif 19/08/2026 (audit moteur) : l'ancien filtre heuristique par
  // mots-clés nom/couleur (occasionFit) produisait des associations
  // accidentelles plutôt que réellement pertinentes — ex. un pantalon
  // tailleur retenu pour "Sortie" uniquement parce qu'il était noir
  // (mot-clé de la regex "soiree"), tandis qu'une jupe ou un jean de
  // formalité identique étaient exclus faute de coïncidence lexicale.
  // La formalité par pièce (R-B3, déjà appliquée dans hardBase) est le
  // signal fiable — retiré, ne plus réintroduire de narrowing par
  // mots-clés ici.
  //
  // `essential` (correctif 26/08/2026) ouvre un dernier barreau de repli :
  // relâcher l'occasion déclarée plutôt que de laisser une catégorie
  // indispensable totalement vide. Réservé aux catégories dont l'absence
  // annule la tenue entière (haut, bas, robe/combinaison, chaussures) :
  // pour une veste ou un bijou, une catégorie vide est un résultat
  // acceptable, et réintroduire une pièce écartée y serait une régression.
  /**
   * Trace de repli — n'est calculée que si un appelant en fournit une. Sans
   * elle, le coût est une lecture de propriété par appel de `poolFor`, et le
   * comportement est identique au caractère près : l'échelle est parcourue
   * comme avant, la trace ne fait que rapporter le barreau retenu.
   */
  const tracer = leviers?.traceRepli;
  /**
   * Une catégorie a-t-elle été servie par un barreau qui abandonne l'occasion
   * déclarée ? Remonté jusqu'à l'écran, qui le dit à l'utilisatrice — la
   * bannière de repli de formalité existait déjà, celle-ci lui manquait.
   */
  let occasionRelachee = false;
  // Marqueur de début — cf. TraceRepli. Émis avant tout appel à `poolFor`,
  // et seulement si quelqu'un écoute.
  if (tracer) tracer({ type: "début", cats: [], essential: false, barreau: -1, nom: "début de tirage", effectifs: [] });
  const noteRepli = (cats: CategoryKey[], essential: boolean, barreau: number, noms: readonly string[], echelle: Item[][]) => {
    // Signalé le 22/09/2026 : une robe déclarée « Travail / Bureau » était
    // proposée en Cocooning. L'échelle avait bien écarté la robe aux barreaux
    // qui respectent l'occasion, puis l'avait reprise au barreau suivant, qui
    // la relâche — sans que rien ne le dise. Le drapeau est posé ici, au seul
    // endroit qui sait quel barreau a servi, plutôt que redéduit ailleurs.
    const barreauxRelachantLOccasion = noms === BARREAUX_VETEMENTS ? 2 : 4;
    if (barreau >= barreauxRelachantLOccasion) occasionRelachee = true;
    if (!tracer) return;
    tracer({
      type: "repli",
      cats: [...cats],
      essential,
      barreau,
      nom: noms[barreau] ?? "aucun barreau non vide",
      effectifs: echelle.map((rung) => rung.filter((i) => cats.includes(i.cat)).length),
    });
  };

  // Une paire admise pour l'occasion va-t-elle avec un vêtement de sport (R-S29 : baskets, chaussons) ? Calculé une fois, à la demande.
  let sportChausseMemo: boolean | null = null;
  /*
   * PAR GRAND FROID (06/12/2026, relevé à la recette homme Streetwear : 18 tenues en baskets à 5° et moins, avec un sweat) : R-S35 ne
   * garde que des bottines ou des bottes ; la paire qui va avec un vêtement de sport doit donc être AUSSI une paire de grand froid.
   * Sinon le sweat était tiré, R-S29 imposait les baskets et R-S35, qui cède devant R-S29, laissait partir des baskets par -2°. Avec
   * cette condition, sans paire qui tienne les deux règles, « R-S29 possible » écarte le sweat et les bottines passent. Aucune règle
   * n'est relâchée : c'est la vérification préalable qui suit enfin R-S35.
   */
  const grandFroidChaussures =
    !leviers?.sansReglesDeGrandFroid && !leviers?.sportPossibleSansGrandFroid && weather.temp <= SEUIL_GRAND_FROID && occasion !== "sport" && !estContexteMaison(occasion, workMode);
  const sportChausse = (): boolean => {
    if (sportChausseMemo == null)
      sportChausseMemo = poolFor(["chaussures"], true).some((i) => i.cat === "chaussures" && chaussureAvecSport(i) && (!grandFroidChaussures || estChaussureDeGrandFroid(i)));
    return sportChausseMemo;
  };
  const poolFor = (cats: CategoryKey[], essential = false): Item[] => {
    if (cats.every((c) => ACCESSORY_CATS.includes(c))) {
      const seasonNoOcc = hardCategoryFilter(seasonPool, formalityOverride);
      const fullNoOcc = hardCategoryFilter(pool, formalityOverride);
      const seasonNoTemp = applyDeclaredOccasionFilter(seasonNoOcc);
      const fullNoTemp = applyDeclaredOccasionFilter(fullNoOcc);
      // Barreaux inchangés : saison+météo, saison seule (repli météo, cf.
      // commentaire applyTempFilter), puis hors saison. Les deux derniers
      // n'existent que pour une catégorie essentielle — chaussures : une
      // tenue sans chaussures après avoir relâché l'occasion sur le haut et
      // le bas serait incohérente.
      const ladder = [
        applyTempFilter(seasonNoTemp), relacheMeteo(seasonNoTemp),
        applyTempFilter(fullNoTemp), relacheMeteo(fullNoTemp),
      ];
      // Occasion relâchée : la saison d'abord (28/09/2026, demandé : « elle
      // doit proposer les chaussures de la saison concernée »). Ces deux
      // barreaux ne servent que si AUCUNE chaussure ne respecte l'occasion ;
      // jusque-là, le tirage se faisait dans toutes les chaussures, et des
      // bottines d'hiver sortaient pour une idée d'été à côté de sandales
      // qui y avaient droit au même titre. Ils relâchent l'occasion comme les
      // suivants (index ≥ 4, cf. noteRepli).
      if (essential)
        ladder.push(applyTempFilter(seasonNoOcc), relacheMeteo(seasonNoOcc), applyTempFilter(fullNoOcc), relacheMeteo(fullNoOcc));
      for (let i = 0; i < ladder.length; i++) {
        if (ladder[i].filter((x) => cats.includes(x.cat)).length) {
          noteRepli(cats, essential, i, BARREAUX_ACCESSOIRES, ladder);
          return ladder[i];
        }
      }
      noteRepli(cats, essential, -1, BARREAUX_ACCESSOIRES, ladder);
      return ladder[ladder.length - 1];
    }
    const echelle = [hardBase, hardBaseMeteoRelachee, hardBaseNoOccWithTemp, hardBaseNoOccMeteoRelachee];
    const withTemp = hardBase.filter((i) => cats.includes(i.cat));
    if (withTemp.length) { noteRepli(cats, essential, 0, BARREAUX_VETEMENTS, echelle); return withTemp; }
    // Repli météo : jamais une catégorie essentielle (ex. le bas) totalement
    // vidée uniquement parce qu'aucune pièce de la capsule ne couvre la
    // météo du jour — cf. commentaire applyTempFilter.
    const noTemp = hardBaseMeteoRelachee.filter((i) => cats.includes(i.cat));
    // Un pool vide rendu à un appelant non essentiel n'est PAS un repli : la
    // catégorie est simplement absente, et la tracer comme barreau 1 ferait
    // compter des replis qui n'ont pas eu lieu.
    if (noTemp.length) { noteRepli(cats, essential, 1, BARREAUX_VETEMENTS, echelle); return noTemp; }
    if (!essential) { noteRepli(cats, essential, -1, BARREAUX_VETEMENTS, echelle); return noTemp; }
    // Repli occasion déclarée, en dernier — la météo reprend la priorité sur
    // ce barreau-ci, exactement comme au-dessus.
    const noOccWithTemp = hardBaseNoOccWithTemp.filter((i) => cats.includes(i.cat));
    if (noOccWithTemp.length) { noteRepli(cats, essential, 2, BARREAUX_VETEMENTS, echelle); return noOccWithTemp; }
    const dernier = hardBaseNoOccMeteoRelachee.filter((i) => cats.includes(i.cat));
    noteRepli(cats, essential, dernier.length ? 3 : -1, BARREAUX_VETEMENTS, echelle);
    return dernier;
  };

  const chosen: Item[] = [];
  // R-B24 (01/11/2026, signalé en capture : « la veste de training n'est pas à associer avec une robe ») — sur une robe ou une
  // combinaison, jamais une veste ni un manteau de sport (vetementDeSport). Dure : sans autre pièce de dessus, la tenue n'en a pas.
  // Renseigné dès que la pièce unique est décidée (plus bas) : pick() ne le lit qu'après.
  let socleRobe = false;
  const pick = (cats: CategoryKey[], essential = true, extra?: (i: Item) => boolean) => {
    let base = poolFor(cats, essential).filter((i) => cats.includes(i.cat));
    // R-B27 : jamais un blazer avec un sweat, dans les deux sens.
    if (!leviers?.blazerAvecSweat) base = base.filter((i) => blazerEtSweatCompatibles(i, chosen));
    // R-S29 possible (04/12/2026, cf. le tirage du haut) : sans paire admise pour un vêtement de sport, un vêtement qui n'en est pas un
    // d'abord, s'il en reste dans ce tirage. Molle.
    if (!leviers?.chaussuresLibresAvecSport && !leviers?.sportPossibleIgnore && occasion !== "sport" && cats.some((c) => CLOTHING_CATS.includes(c)) && !sportChausse()) {
      const sansSport = base.filter((i) => !CLOTHING_CATS.includes(i.cat) || !vetementDeSport(i));
      if (sansSport.some((i) => cats.includes(i.cat))) base = sansSport;
    }
    if (socleRobe && !leviers?.vesteDeSportSurRobe) base = base.filter((i) => !OUTERWEAR_CATS.includes(i.cat) || !vetementDeSport(i));
    // R-S30 (20/11/2026, demandé : « pas de brassière ou tenue de sport avec des pièces non sport ») — une tenue de sport au sens strict
    // (tenueDeSport : brassière, legging, jogging…) ne reçoit que des vêtements de sport (vetementDeSport : un sweat, un coupe-vent y
    // vont) ; une tenue commencée en pièces de ville ne reçoit pas de pièce de sport stricte. Dure : sans pièce compatible, l'emplacement
    // reste vide (le manque est signalé), jamais une jupe sous une brassière.
    if (!leviers?.sportAvecNonSport) {
      if (chosen.some((c) => estVetement(c) && tenueDeSport(c))) base = base.filter((i) => !estVetement(i) || vaAvecLeSport(i));
      else if (chosen.some((c) => estVetement(c) && !vaAvecLeSport(c))) base = base.filter((i) => !estVetement(i) || !tenueDeSport(i));
    }
    // Priorité au réel sur un groupe de catégories fusionnées pour un même
    // tirage (correctif 22/08/2026, signalé : un jean réel ajouté au
    // dressing n'apparaissait presque jamais, noyé parmi les 20+ pantalons/
    // shorts/jupes suggérés de la capsule pour le même tirage "bas").
    // wardrobePool applique déjà "pièces réelles sinon capsule" catégorie
    // par catégorie exacte — mais BOTTOMS (pantalon+jean+short+jupe),
    // TOP_LAYER_CATS (haut+pull) et le groupe accessoire/bijou/sac d'un
    // remplacement manuel combinent plusieurs catégories dans un seul
    // tirage, où le réel d'une catégorie se retrouvait mélangé à parts
    // égales avec la capsule des autres. Dès qu'au moins une pièce réelle
    // existe dans ce groupe, la capsule est écartée pour CE tirage.
    //
    // Exception pour la pièce imposée (correctif 26/08/2026, signalé : un
    // article de la capsule n'affichait aucune idée de tenue dès qu'une pièce
    // réelle existait dans le même tirage). Sur "Les idées de tenues", la
    // question posée est "comment porter CETTE pièce" : l'écran l'ajoute au
    // pool, mais cette règle l'en réévinçait aussitôt, si bien qu'aucun des
    // 30 tirages × 10 occasions ne la contenait — écran vide, alors même que
    // la capsule regorgeait de pièces compatibles. Réintégrée ici comme
    // simple candidate à côté du réel (jamais à la place, jamais forcée) :
    // la priorité au réel reste entière pour toutes les autres pièces.
    // Affectait robes/combinaisons, bas, vestes, manteaux, sacs et bijoux —
    // les hauts et chaussures se tirent hors de pick() et y échappaient.
    const real = base.filter((i) => !isCatalogId(i.id));
    // La pièce ADAPTÉE avant le réel (14/10/2026, demandé : « il faut surtout pousser la pièce adaptée à l'occasion ») : en Voyage, si
    // aucune pièce réelle du groupe n'est décontractée (R-S19) et que la capsule en a une, la priorité au réel ne s'applique pas — la
    // préférence R-S19 ci-dessous la retient.
    // Décontractée ET pas en denim (14/10/2026, demandé : « pour le voyage il ne faut pas privilégier du tissu denim »).
    const souple = (i: Item) => formalityOf(i) <= 1 && !estDenim(i);
    const confortAvantReel =
      occasion === "voyage" && !leviers?.sansConfortVoyage && !real.some(souple) && base.some((i) => isCatalogId(i.id) && souple(i));
    if (real.length && !confortAvantReel) {
      const pinned = pinnedId != null && !real.some((i) => i.id === pinnedId) ? base.find((i) => i.id === pinnedId) : undefined;
      base = pinned ? [...real, pinned] : real;
    }
    // Préférence molle optionnelle passée par l'appelant (ex. R-S17
    // ci-dessous, "pas de robe chemise en sortie festive") — même esprit
    // que les autres filtres de cette fonction : jamais exclusive.
    if (extra) {
      const filtered = base.filter(extra);
      if (filtered.length) base = filtered;
    }
    // Préférence pluie (R-B16, recette 20/08/2026) — n'écarte rien, juste une
    // inclination pour une veste/un manteau qui résiste à la pluie quand il
    // pleut, seulement si ça laisse au moins une option (même esprit que
    // R-S10 ci-dessous, jamais de catégorie essentielle bloquée).
    if (isRainy(weather) && cats.some((c) => OUTERWEAR_CATS.includes(c))) {
      const rainResistant = base.filter((i) => i.resistePluie);
      if (rainResistant.length) base = rainResistant;
    }
    // R-S19 (14/10/2026, signalé : « pour un trajet il faut privilégier des pièces avec formalités moins élevées ») — en Voyage, les
    // pièces les plus décontractées (formalité ≤ 1) d'abord, si la catégorie en a. Préférence molle : jamais une catégorie vidée.
    if (occasion === "voyage" && !leviers?.sansConfortVoyage) {
      const souples = base.filter(souple);
      if (souples.length) base = souples;
      // Puis la matière de la saison (coton stretch ou mélangé en automne-hiver, lin ou coton naturel au printemps-été) : molle aussi.
      const matiere = base.filter((i) => matiereDeVoyage(i, weather.season));
      if (matiere.length) base = matiere;
    }
    // R-S28 (04/11/2026, demandé : « pour une activité lors d'un date il faut privilégier une tenue décontractée ») — en Rendez-vous
    // amoureux · Activité, les pièces décontractées (formalité ≤ 1) d'abord, si la catégorie en a. La formalité 1 du contexte n'était
    // qu'un MINIMUM : une robe moulante et des escarpins passaient. Molle, comme R-S19 : jamais une catégorie vidée, le dressing reste
    // prioritaire sur la capsule. ARBITRAGE ÉDITORIAL instruit sur ces contextes : Activité, puis Cinéma / balade le même jour (demandé :
    // « pour Cinéma et balade la tenue doit être décontractée également ») ; « Verre » non concerné.
    if (decontracteEnActivite) {
      const decontractees = base.filter((i) => formalityOf(i) <= 1);
      if (decontractees.length) base = decontractees;
    }
    // Préférence pour la palette personnelle — n'écarte rien, juste une inclination
    // quand elle laisse assez d'options (R-S10, esprit "préférence molle, jamais exclusive").
    // Un article à FALLBACK_HEX (couleur jamais renseignée) échappe à ce
    // filtre (correctif 20/08/2026) : sinon il ne matche jamais la palette
    // et se fait donc écarter à CHAQUE tirage dès qu'une alternative dans
    // la palette existe — en pratique jamais choisi, pas juste "moins".
    //
    // Colorimétrie (30/09/2026) : candidatsCouleur rend exactement la règle
    // ci-dessus sans colorimétrie ou loin du visage, et y ajoute les paliers
    // de la saison près du visage.
    // R-S23 (30/10/2026, demandé : « on ne met pas ensemble deux pièces sans manches, surtout en automne ou hiver ») — une pièce
    // sans manches déjà dans la tenue : la suivante en a, si la catégorie le permet. En automne-hiver, une couche facultative sans
    // manches n'est pas ajoutée du tout ; une catégorie essentielle n'est jamais vidée (toujours une tenue). Au printemps-été, une
    // préférence seulement. Les manches doivent être DÉCLARÉES (Item.manches, jamais déduites d'un nom). ARBITRAGE ÉDITORIAL sur la
    // portée saisonnière (« surtout »).
    if (!leviers?.deuxSansManches && chosen.some((c) => c.manches === "sans")) {
      const avecManches = base.filter((i) => i.manches !== "sans");
      if (avecManches.length) base = avecManches;
      else if (weather.season === "Automne / Hiver" && !essential) base = [];
    }
    const candidates = harmoniser(candidatsCouleur(base, preferredHexes, colo), chosen, essential);
    const picked = rand(candidates);
    if (picked) chosen.push(picked);
    return picked;
  };
  const hasCat = (cats: CategoryKey[]) => pool.some((i) => cats.includes(i.cat));

  // minFormality suit formalityOverride quand fourni (cf. generateOutfitWithFallback)
  // — dressy (R-B6 baskets, layering habillé...) en découle directement,
  // plutôt que de rappeler isDressy() sur l'occasion brute, pour rester
  // cohérent avec le palier effectivement utilisé par ce tirage.
  const minFormality = formalityOverride ?? (occasion !== "all" ? effectiveFormality(occasion, workMode, dateContext) : 0);
  const dressy = minFormality >= 3;
  /** R-S28 : en Rendez-vous · Activité ou Cinéma / balade, les pièces décontractées d'abord (cf. pick(), le haut et les chaussures). */
  const decontracteEnActivite = occasion === "date" && DATES_DECONTRACTEES.includes(dateContext) && !leviers?.sansDecontracteEnActivite;

  const ids: number[] = [];
  let compensatingVeste: Item | null = null;
  // Haut/robe retenu(e) trop frais(che) pour la météo (repli météo de
  // poolFor) — traqué pour la compensation R-B18 plus bas, une fois toutes
  // les couches probabilistes (veste, robeLayer, R-B8) déjà décidées.
  let primaryTop: Item | null = null;
  // Robe/jupe/short trop frais pour la météo (repli météo de poolFor,
  // cf. applyTempFilter) : compensé par un collant de saison plutôt que
  // simplement toléré tel quel — signalé le 21/08/2026 ("il faudrait
  // inciter à mettre un collant de la saison"), précisé ensuite : usage
  // féminin uniquement ("et que pour les femmes"), jamais pour un profil
  // homme (un short homme trop frais n'appelle pas de collant). Jamais non
  // plus pour un pantalon/jean (R-B19 — les collants ne se portent qu'avec
  // robe/jupe/short).
  //
  // Déclencheur élargi pour le short (26/08/2026, révision R-B19 — pas une
  // nouvelle règle) : en dehors de la période été (Automne/Hiver/Printemps),
  // un short reste possible (R-B20 ne l'exclut qu'en dessous de 22°C, pas
  // par saison) mais doit systématiquement être associé à un collant — plus
  // seulement dans le cas de repli météo. Jupe/robe gardent exactement
  // l'ancien déclencheur (repli météo uniquement), inchangé.
  let needsCollant = false;
  // R-B19 bis (05/11/2026, signalé : une robe du dressing à 6 °C, sans collants ; seuil de 15 °C validé par la propriétaire). Les pièces du
  // dressing n'ont pas de température minimale déclarée (seules celles du catalogue en portent une) : la règle ne s'y appliquait jamais.
  // Sans borne déclarée, 15 °C : la borne haute des collants opaques du catalogue, celle où les plus fins (dès 12 °C) prennent le relais.
  // Une pièce qui déclare sa borne garde la sienne.
  //
  // R-B19 ter (16/12/2026, signalé : une robe pull en maille à 6 °C, sans collants — « il manque des collants avec cette robe »). La
  // borne qu'une pièce déclare dit à partir de quand ELLE se porte (une robe en maille, dès 5 °C), pas à partir de quand les jambes
  // peuvent rester nues : sous 15 °C, une robe ou une jupe appelle donc toujours des collants, quelle que soit sa borne ; une borne
  // plus haute que 15 °C (une robe d'été) garde la sienne. Remplace « une pièce qui déclare sa borne garde la sienne » (05/11/2026).
  const seuilCollant = (i: Item): number =>
    leviers?.sansCollantParDefaut
      ? i.meteoMinTemp ?? -Infinity
      : leviers?.collantSelonLaBorneDeLaPiece
        ? i.meteoMinTemp ?? SEUIL_COLLANT_SANS_BORNE
        : Math.max(i.meteoMinTemp ?? SEUIL_COLLANT_SANS_BORNE, SEUIL_COLLANT_SANS_BORNE);
  // Correctif 22/08/2026 (signalé : "aucune de mes combinaisons ne me soit
  // proposées dans les tenues recommandées") — ce tirage "pièce unique" ne
  // portait que sur la catégorie "robe", jamais "combinaison", alors que les
  // deux sont traitées comme équivalentes partout ailleurs dans ce fichier
  // (R-B5, compositionRoleOf côté écran...). Une combinaison réelle du
  // dressing n'avait donc littéralement aucune chance d'être choisie ici,
  // quel que soit le correctif harmonize() du 22/08/2026 sur le style — le
  // bug était en amont, dans la liste de catégories elle-même.
  /**
   * UNE SILHOUETTE NE JUSTIFIE PAS D'ABANDONNER UNE OCCASION DÉCLARÉE.
   *
   * Signalé le 22/09/2026 : une robe déclarée pour une occasion habillée
   * était proposée en Cocooning. La cause n'était pas le filtre d'occasion,
   * qui l'écartait correctement, mais l'ordre des décisions — la silhouette
   * était tirée AVANT l'échelle, puis l'échelle descendait jusqu'à relâcher
   * l'occasion pour honorer ce tirage. Le moteur relâchait donc une règle
   * pour tenir un choix qu'il pouvait simplement faire autrement : mesuré sur
   * 200 tirages du même pool, 127 produisaient une tenue complète SANS rien
   * relâcher.
   *
   * La robe reste évidemment proposée quand elle est régulière, et aussi
   * quand elle est la seule issue — si haut + bas exige lui aussi un
   * relâchement, rien n'est gagné à préférer l'un à l'autre, et la garantie
   * « toujours une tenue » prime.
   *
   * Barreaux 0 et 1 seulement : tous deux respectent l'occasion déclarée (le
   * barreau 1 ne relâche que la météo). Ce sont les barreaux 2 et 3 qui
   * l'abandonnent.
   */
  const dispoSansRelacherOccasion = (cats: readonly CategoryKey[]) =>
    hardBase.some((i) => cats.includes(i.cat)) || hardBaseMeteoRelachee.some((i) => cats.includes(i.cat));
  const robeExigeUnRelachement = !dispoSansRelacherOccasion(ONEPIECE_CATS);
  const hautBasSansRelachement =
    dispoSansRelacherOccasion(["haut"]) && dispoSansRelacherOccasion(BOTTOMS);
  // Levier de mesure : reproduit le comportement d'avant le 22/09, pour
  // mesurer les deux bras dans une même exécution sur le même pool.
  const robeMemeSiRelachement = leviers?.robeMemeSiOccasionRelachee === true;
  const robeAutorisee = robeMemeSiRelachement || !robeExigeUnRelachement || !hautBasSansRelachement;
  // R-S21 (30/10/2026, demandé : « pour le voyage on évite de proposer une combinaison car ce n'est pas pratique ») — en Voyage, la
  // pièce unique est une robe ; sans robe possible, la tenue part sur haut + bas. Évitée, pas interdite : une combinaison reste tirée
  // quand haut + bas exigerait de relâcher l'occasion (même garantie « toujours une tenue » que robeAutorisee ci-dessus).
  // poolFor n'est appelé qu'une fois le tirage à 40 % passé, comme avant : il signale les relâchements qu'il fait (occasionRelachee).
  const eviterCombinaison = occasion === "voyage" && !leviers?.combinaisonEnVoyage;
  // Sans aucun haut ou sans aucun bas dans le pool, la pièce unique est la seule tenue possible : tentée à chaque essai (01/11/2026).
  // Avant, à 40 % des essais seulement : une fois sur ~20 000, aucun des 20 essais ne la tentait et la tenue restait vide.
  const sansHautOuSansBas = !hasCat(["haut"]) || !hasCat(BOTTOMS);
  const piecesUniques = (sansHautOuSansBas || Math.random() < 0.4) && robeAutorisee ? poolFor(ONEPIECE_CATS, true) : [];
  const combinaisonEvitee = eviterCombinaison && hautBasSansRelachement && piecesUniques.every((i) => i.cat === "combinaison");
  // R-S28 : en Rendez-vous · Activité, une pièce unique habillée (formalité > 1) n'est pas le socle quand un haut ET un bas décontractés
  // existent sans relâcher l'occasion — même principe que R-S21 : évitée, pas interdite (sans haut + bas décontractés, la robe reste).
  const decontracte = (i: Item) => formalityOf(i) <= 1;
  const robeHabilleeEvitee =
    decontracteEnActivite &&
    piecesUniques.length > 0 &&
    !piecesUniques.some(decontracte) &&
    hardBase.some((i) => i.cat === "haut" && decontracte(i)) &&
    hardBase.some((i) => BOTTOMS.includes(i.cat) && decontracte(i));
  // R-S33 (03/12/2026, signalé : une robe bordeaux épaules dénudées pour « Pour ton voyage » par 5° ; arbitré : « Robe ≤ 1 seulement »)
  // — en Voyage, la robe du socle est une robe de voyage (robeDeVoyage : décontractée, et pas épaules ou bras nus par temps frais).
  // Même principe que R-S21 et R-S28 : évitée, pas interdite. Sans robe de voyage, la tenue part sur haut + bas quand un haut ET un bas
  // décontractés existent ; sinon la robe reste (toujours une tenue). Avant, seul le tri dans la catégorie préférait la formalité ≤ 1 :
  // une robe habillée restait le socle 4 fois sur 10 quand elle était la seule robe.
  const robesDeVoyageSeulement = occasion === "voyage" && !leviers?.robeHabilleeEnVoyage;
  const robeDeVoyageEvitee =
    robesDeVoyageSeulement &&
    piecesUniques.length > 0 &&
    !piecesUniques.some((i) => robeDeVoyage(i, weather.temp)) &&
    hardBase.some((i) => i.cat === "haut" && decontracte(i)) &&
    hardBase.some((i) => BOTTOMS.includes(i.cat) && decontracte(i));
  const useRobe = piecesUniques.length > 0 && !combinaisonEvitee && !robeHabilleeEvitee && !robeDeVoyageEvitee;
  socleRobe = useRobe;
  if (useRobe) {
    // R-S17 (25/08/2026, signalé) — même principe que pour le haut ci-dessous :
    // pas de robe chemise en soirée habillée, préférence molle.
    const extraR17: ((i: Item) => boolean) | undefined = soireeHabilleeTirage ? (i) => i.subtype !== "Chemise" : undefined;
    // R-S21 : en Voyage, la robe avant la combinaison (préférence molle, comme R-S17).
    // R-S33 : en Voyage, une robe de voyage d'abord (molle, comme R-S21 : jamais la catégorie vidée).
    const extraVoyage = eviterCombinaison
      ? (i: Item) => i.cat !== "combinaison" && (!robesDeVoyageSeulement || robeDeVoyage(i, weather.temp))
      : robesDeVoyageSeulement
        ? (i: Item) => robeDeVoyage(i, weather.temp)
        : undefined;
    const r = pick(ONEPIECE_CATS, true, extraR17 ?? extraVoyage);
    if (r) ids.push(r.id);
    primaryTop = r;
    // Collant seulement pour une robe (jambes nues) — une combinaison
    // couvre déjà les jambes comme un pantalon, R-B19 ne s'y applique pas.
    if (r && r.cat === "robe" && weather.temp < seuilCollant(r)) needsCollant = true;
  } else {
    // Formalité du haut compensée par une veste structurée (recette
    // 19/08/2026, audit moteur) : "t-shirt + blazer" doit pouvoir
    // constituer une tenue bureau valide. On ne cherche cette compensation
    // que si aucun haut n'atteint seul la formalité requise — jamais pour
    // le bas, qui doit rester autonome (poolFor(BOTTOMS) reste soumis au
    // plancher plein, cf. hardCategoryFilter).
    // P1 (levier de mesure, inerte par défaut) — sans lui la catégorie demandée
    // reste "haut" seule : aucun pull ne peut être haut principal.
    const ouverturePull = leviers?.pullCommeHautPrincipal;
    const hautCandidates = poolFor(ouverturePull ? TOP_LAYER_CATS : ["haut"], true).filter(
      (i) => i.cat !== "pull" || ouverturePull === "tous" || (ouverturePull === "base" && rolePieceOf(i) === "base")
    );
    // Correctif 26/08/2026 (signalé : un haut explicitement ouvert à
    // "festive" n'apparaissait jamais dans une tenue festive) — ce second
    // plancher rejouait formalityOf() brut sur le haut, sans reprendre
    // l'exemption que hardCategoryFilter accorde déjà à une occasion
    // déclarée sur la pièce (correctif 23/08/2026, R-B3). Une pièce que
    // R-B3 avait volontairement laissée passer était donc réexclue ici,
    // sauf à trouver une veste compensatrice — l'exemption n'avait plus
    // aucun effet là où elle comptait le plus. Le plancher reste entier
    // pour les pièces qui ne déclarent rien : la compensation par veste
    // garde tout son rôle, seule la déclaration explicite y échappe.
    const declaredForOccasion = (i: Item): boolean =>
      occasion !== "all" && Boolean(i.occasion && i.occasion.includes(occasion));
    const hautMeetingFloor = dressy
      ? hautCandidates.filter((i) => formalityOf(i) >= minFormality || declaredForOccasion(i))
      : hautCandidates;
    let hautPool = hautMeetingFloor;
    if (dressy && !hautMeetingFloor.length && hautCandidates.length) {
      const vesteCandidates = hardBase.filter((i) => i.cat === "veste" && formalityOf(i) >= minFormality);
      // R-B27 : un blazer compensateur n'est tiré que si un haut autre qu'un sweat peut l'accompagner, et ce haut est alors tiré.
      const sansSweat = hautCandidates.filter((i) => !estSweat(i));
      const vestesPossibles = leviers?.blazerAvecSweat || sansSweat.length ? vesteCandidates : vesteCandidates.filter((i) => !estVesteBlazer(i));
      compensatingVeste = rand(harmoniser(vestesPossibles, chosen, false));
      if (compensatingVeste) hautPool = !leviers?.blazerAvecSweat && estVesteBlazer(compensatingVeste) ? sansSweat : hautCandidates;
    }
    // R-S17 (25/08/2026, signalé) — soirée habillée (ex-« Sortie festive ») : on privilégie un
    // haut, mais pas une chemise/chemisier (trop bureau/quotidien pour ce
    // contexte) — préférence molle, jamais exclusive : repli sur le pool
    // complet si aucune alternative n'existe.
    if (soireeHabilleeTirage) {
      const nonChemise = hautPool.filter((i) => !["Chemise", "Chemisier"].includes(i.subtype ?? ""));
      if (nonChemise.length) hautPool = nonChemise;
    }
    // Manches longues par temps frais (01/10/2026, demandé : « ajouter la
    // notion de manches longues », usage « tenue du jour ») — préférence
    // molle, jamais exclusive : à SEUIL_SOIREE_FRAICHE ou en dessous, un haut
    // à manches longues est tiré de préférence quand le pool en compte au
    // moins un. Ni Sport ni Cocooning (tenues techniques ou d'intérieur), et
    // jamais quand l'appelant impose une pièce (pinnedId), qui doit rester
    // tirable. Sans donnée de manches dans le pool, rien ne change.
    if (
      !leviers?.manchesIgnorees &&
      pinnedId == null &&
      weather.temp <= SEUIL_SOIREE_FRAICHE &&
      occasion !== "sport" &&
      occasion !== "cocooning"
    ) {
      const longues = hautPool.filter((i) => i.manches === "longues");
      if (longues.length) hautPool = longues;
    }
    // R-S19 pour le haut, tiré hors de pick() : en Voyage, pas de denim, puis la matière de la saison. Molle.
    if (occasion === "voyage" && !leviers?.sansConfortVoyage && pinnedId == null) {
      const sansDenim = hautPool.filter((i) => !estDenim(i));
      if (sansDenim.length) hautPool = sansDenim;
      const matiere = hautPool.filter((i) => matiereDeVoyage(i, weather.season));
      if (matiere.length) hautPool = matiere;
    }
    // R-S28 pour le haut, tiré hors de pick() : en Rendez-vous · Activité, un haut décontracté d'abord. Molle.
    if (decontracteEnActivite && pinnedId == null) {
      const decontractes = hautPool.filter((i) => formalityOf(i) <= 1);
      if (decontractes.length) hautPool = decontractes;
    }
    // R-S30 pour le haut, tiré hors de pick() et AVANT le bas : un haut de sport strict (une brassière) n'est tiré que si un bas de sport
    // existe pour l'accompagner (règle dure ci-dessus : sans lui, la tenue resterait sans bas).
    if (!leviers?.sportAvecNonSport && pinnedId == null && !hardBase.some((i) => BOTTOMS.includes(i.cat) && vetementDeSport(i))) {
      const sansSportStrict = hautPool.filter((i) => !tenueDeSport(i));
      if (sansSportStrict.length) hautPool = sansSportStrict;
    }
    // R-S29 POSSIBLE (04/12/2026, relevé à la recette homme d'hiver : en Travail, Rendez-vous ou Cérémonie, un « Sweat col rond premium »
    // tiré comme haut exigeait des baskets (R-S29), que l'occasion écarte (R-B6) : la tenue partait sans chaussures). Quand aucune paire
    // admise ne va avec un vêtement de sport, un haut qui n'en est pas un d'abord, s'il en reste. Molle : les deux règles restent dures.
    if (!leviers?.chaussuresLibresAvecSport && !leviers?.sportPossibleIgnore && pinnedId == null && !sportChausse()) {
      const sansSport = hautPool.filter((i) => !vetementDeSport(i));
      if (sansSport.length) hautPool = sansSport;
    }
    // Même règle que dans pick() ci-dessus (exemption FALLBACK_HEX comprise).
    const h = rand(harmoniser(candidatsCouleur(hautPool, preferredHexes, colo), chosen, true));
    if (h) chosen.push(h);
    primaryTop = h;
    const b = pick(BOTTOMS);
    if (h) ids.push(h.id);
    if (b) ids.push(b.id);
    if (compensatingVeste) { chosen.push(compensatingVeste); ids.push(compensatingVeste.id); }
    if (b && b.cat === "jupe" && weather.temp < seuilCollant(b)) needsCollant = true;
    if (b && b.cat === "short" && currentSeasonKey() !== "Été") needsCollant = true;
  }
  if (needsCollant && gender === "femme") {
    // Recherche dédiée, jamais dérivée de poolFor (correctif 26/08/2026,
    // signalé) : l'échelle de replis des accessoires retient le premier
    // barreau contenant AU MOINS UN accessoire, pas nécessairement celui que
    // l'appelant cherche. Une ceinture — sans aucune contrainte de
    // température — validait donc le barreau filtré météo pour tout le
    // monde, et les collants, eux écartés par ce filtre sous leur
    // meteo_min_temp, disparaissaient avec lui. Mesuré : sur la capsule
    // Glamour Hiver, 100 % des pièces courtes sortaient avec collants à 2 °C
    // tant qu'ils étaient le seul accessoire, 0 % dès qu'on ajoutait une
    // ceinture. Une pièce sans rapport décidait du sort d'une autre.
    //
    // R-B19 étant une compensation thermique, la météo ne peut pas non plus
    // être un motif d'exclusion ici : on préfère la paire dont la plage
    // couvre la température du jour, mais on n'en laisse jamais aucune —
    // des jambes nues à 2 °C sont un défaut plus grave qu'un denier
    // imparfait.
    const allCollants = pool.filter((i) => i.cat === "accessoire" && i.accessoireType === "Collants");
    const inTemp = allCollants.filter(
      (i) =>
        (i.meteoMinTemp == null || weather.temp >= i.meteoMinTemp) && (i.meteoMaxTemp == null || weather.temp <= i.meteoMaxTemp)
    );
    const collantPool = inTemp.length ? inTemp : allCollants;
    const collant = rand(harmoniser(collantPool, chosen, false));
    if (collant && !ids.includes(collant.id)) { chosen.push(collant); ids.push(collant.id); }
  }
  // Entretien + chemise : toujours un blazer/veste légère par-dessus,
  // peu importe météo/saison (nouveau 21/08/2026, décidé) — jamais
  // probabiliste comme vesteProbability pour le reste des occasions/hauts.
  const isChemise = (i: Item | null): boolean => !!i && !!i.subtype && i.subtype.toLowerCase().includes("chemise");
  const forceEntretienVeste = occasion === "travail_formel" && workMode === "Entretien" && isChemise(primaryTop);

  // Veste décidée AVANT le calque haut/pull (correctif 21/08/2026, signalé :
  // veste + layering proposés ensemble) — une veste et un calque (chemise
  // ouverte, cardigan, gilet, sweat) jouent le même rôle de superposition ;
  // cumuler les deux est redondant et encombre visuellement la silhouette.
  // Veste intégrée par temps frais (30/09/2026) : un haut de base, à
  // SEUIL_SOIREE_FRAICHE ou en dessous, part avec sa veste — jamais un pull
  // (déjà une couche), une robe, ni Sport et Cocooning (R-S14 les traite à
  // part). Un « haut » est un vêtement de base au sens de R-B9 : la veste
  // ne crée aucune violation. Sans veste de saison dans le pool, pick() ne
  // rend rien et la suggestion R-S14 reste le repli.
  const vesteFraicheRequise =
    !leviers?.vesteFraicheFacultative &&
    occasion !== "cocooning" &&
    occasion !== "sport" &&
    weather.temp <= SEUIL_SOIREE_FRAICHE &&
    ((primaryTop?.cat === "haut" &&
      // Longueur des manches (01/10/2026) : un haut à manches longues ne
      // l'exige pas — la veste y reste un tirage à part. Inconnue (aucune
      // donnée), le comportement est celui d'avant : la veste est forcée.
      (leviers?.manchesIgnorees || primaryTop.manches !== "longues")) ||
      // UNE ROBE QUI LAISSE LES BRAS NUS (02/12/2026, demandé à propos de la robe noire à bretelles : « au printemps on met une veste
      // dessus ») : sans manches ou à manches courtes, elle part elle aussi avec sa veste par temps frais. Limité à ces robes : une robe à
      // manches longues, ou dont les manches sont inconnues, garde la règle d'avant (aucune veste imposée — 30/09/2026).
      (!leviers?.robeBrasNusSansVeste && primaryTop?.cat === "robe" && brasNus(primaryTop)));
  let hasVeste = !!compensatingVeste;
  if (!hasVeste && (forceEntretienVeste || vesteFraicheRequise || Math.random() < vesteProbability(occasion, workMode))) {
    const v = pick(["veste"], forceEntretienVeste);
    if (v) {
      hasVeste = true;
      if (!ids.includes(v.id)) ids.push(v.id);
    }
  }
  // Entretien + chemise, par temps froid : un manteau par-dessus (nouveau
  // 21/08/2026, décidé, "en hiver on met un manteau dessus"). Pas de
  // signal saison explicite disponible ici — la plage meteo_min_temp/
  // meteo_max_temp propre à chaque manteau fait déjà ce tri : si aucun
  // manteau de la capsule ne couvre la météo du jour, rien n'est ajouté,
  // jamais forcé hors de sa plage déclarée.
  if (forceEntretienVeste) {
    const manteau = pick(["manteau"], false);
    if (manteau && !ids.includes(manteau.id)) ids.push(manteau.id);
  }
  // LE MANTEAU PAR LE FROID (19/10/2026, cf. SEUIL_MANTEAU) : sous 12°, un manteau de saison par-dessus, robe comprise. pick() ne rend que
  // des pièces admises par les règles dures (saison, bornes de température, occasion) : sans manteau éligible, rien n'est forcé.
  if (
    !leviers?.sansManteauParLeFroid &&
    occasion !== "cocooning" &&
    occasion !== "sport" &&
    weather.temp < SEUIL_MANTEAU &&
    !ids.some((id) => chosen.some((c) => c.id === id && c.cat === "manteau"))
  ) {
    // LE PLUS CHAUD À LA PLUS BASSE TEMPÉRATURE (21/11/2026, arbitré par la propriétaire : la règle de « Pour l'extérieur » s'applique
    // au moteur). La température de référence est la plus basse que le moteur connaisse (celle du jour, ou du soir si elle est plus
    // basse) ; les manteaux admis y sont classés par manteauxParChaleur — un manteau trop léger (plancher : trench 10°, coupe-vent 12°…)
    // en dernier, puis le plafond le plus bas d'abord. Seuls ceux du premier rang (même chaleur) restent tirables : la diversité joue entre
    // manteaux également chauds, jamais un trench quand un manteau de laine est admis. Aucun manteau admis à cette température : la règle
    // d'avant (pick seul), rien n'est retiré.
    const tempFroide = Math.min(weather.temp, weather.tempSoir ?? weather.temp);
    const parChaleur = leviers?.manteauSansChaleur ? [] : manteauxParChaleur(poolFor(["manteau"], false).filter((m) => m.cat === "manteau"), tempFroide);
    const premier = parChaleur[0];
    const rang = (m: Item) => `${manteauTropLeger(m, tempFroide) ? 1 : 0}|${m.meteoMaxTemp ?? "∞"}`;
    const memeRang = (m: Item) => !!premier && parChaleur.includes(m) && rang(m) === rang(premier);
    const manteau = (premier ? pick(["manteau"], false, memeRang) : null) ?? pick(["manteau"], false);
    if (manteau && !ids.includes(manteau.id)) ids.push(manteau.id);
  }
  // R-B25 — la longueur des couches (levier de mesure sansLongueurDesCouches) : une veste ne dépasse pas sous le manteau. D'abord un AUTRE MANTEAU,
  // assez long, parmi ceux que les règles admettent (la tenue garde sa veste) ; à défaut, la veste qui dépasse quitte la tenue — jamais
  // celle qui compense la formalité de la tenue (compensatingVeste) : sans elle, la tenue retomberait sous le niveau de l'occasion. Ce
  // cas-là (arbitré le 12/11/2026) se règle À L'AFFICHAGE : « Pour l'extérieur » propose un manteau de la capsule assez long, sinon
  // conseille un manteau plus long (coucheExterieure.ts).
  if (!leviers?.sansLongueurDesCouches) {
    const portees = ids.map((id) => pool.find((x) => x.id === id) ?? chosen.find((x) => x.id === id)).filter((x): x is Item => !!x);
    const manteauPorte = portees.find((x) => x.cat === "manteau");
    const vestes = portees.filter((x) => x.cat === "veste");
    if (manteauPorte && vestes.some((v) => vestePlusLongueQueLeManteau(v, manteauPorte))) {
      const couvrants = poolFor(["manteau"], false).filter((m) => m.cat === "manteau" && m.id !== manteauPorte.id && !vestes.some((v) => vestePlusLongueQueLeManteau(v, m)));
      const autre = rand(harmoniser(couvrants, chosen, false));
      if (autre) {
        ids.splice(ids.indexOf(manteauPorte.id), 1, autre.id);
        const k = chosen.findIndex((x) => x.id === manteauPorte.id);
        if (k >= 0) chosen.splice(k, 1, autre);
      } else {
        for (const v of vestes) {
          if (v.id === compensatingVeste?.id || !vestePlusLongueQueLeManteau(v, manteauPorte)) continue;
          ids.splice(ids.indexOf(v.id), 1);
          const k = chosen.findIndex((x) => x.id === v.id);
          if (k >= 0) chosen.splice(k, 1);
        }
      }
    }
  }
  // R-S27 (01/11/2026, demandé : « en télétravail propose plutôt un gilet ») — là où une veste ou un manteau seraient venus (veste par
  // temps frais, manteau sous SEUIL_MANTEAU), un gilet : une maille OUVERTE (fermetureMaille), jamais un pull fermé par-dessus la
  // robe ou le haut. Sans gilet de saison dans le pool, rien n'est ajouté. Pas si la tenue a déjà une maille.
  if (
    estContexteMaison(occasion, workMode) &&
    occasion !== "cocooning" &&
    !leviers?.vesteEnTeletravail &&
    (vesteFraicheRequise || weather.temp < SEUIL_MANTEAU) &&
    !chosen.some((c) => c.cat === "pull") &&
    !ids.some((id) => pool.find((x) => x.id === id)?.cat === "pull") &&
    // R-B26 : jamais un gilet sur une robe pull.
    !chosen.some(estRobePull)
  ) {
    const gilets = poolFor(["pull"], false).filter(
      (i) => i.cat === "pull" && fermetureMaille(i) === "ouverte" && !ids.includes(i.id) && (leviers?.blazerAvecSweat || blazerEtSweatCompatibles(i, chosen))
    );
    const gilet = rand(harmoniser(gilets, chosen, false));
    if (gilet) {
      ids.push(gilet.id);
      chosen.push(gilet);
    }
  }
  // R-B5 assoupli (nuance demandée le 19/08/2026) : une robe/combinaison
  // reste self-sufficient face à un haut/bas "base" (redondant), mais une
  // pièce role_piece = "calque" par-dessus (chemise ouverte, gilet léger)
  // est un vrai geste stylistique, jamais en contexte habillé — seulement
  // décontracté, jamais systématique, jamais non plus si une veste est déjà
  // dans la tenue (même rôle de superposition, cf. plus haut).
  if (useRobe && !dressy && !hasVeste && Math.random() < 0.3) {
    // Une chemise ample sur une combinaison sans manches en est aussi un, même notée « base » (16/10/2026, chemiseAmpleSurCombinaison).
    const robeLayerCandidates = hardBase.filter(
      (i) =>
        TOP_LAYER_CATS.includes(i.cat) &&
        (rolePieceOf(i) === "calque" || (primaryTop != null && chemiseAmpleSurCombinaison(i, primaryTop))) &&
        // R-B26 : sur une robe pull, aucune pièce de la catégorie pull.
        !(i.cat === "pull" && chosen.some(estRobePull)) &&
        // R-B27 : jamais un sweat avec un blazer.
        (leviers?.blazerAvecSweat || blazerEtSweatCompatibles(i, chosen)) &&
        // R-S29 possible (04/12/2026).
        (leviers?.chaussuresLibresAvecSport || leviers?.sportPossibleIgnore || !vetementDeSport(i) || sportChausse())
    );
    // Calque près du visage : la colorimétrie s'y applique (sans préférence
    // de palette, qui n'y a jamais joué — sans colorimétrie, liste inchangée).
    const robeLayer = rand(harmoniser(candidatsCouleur(robeLayerCandidates, [], colo), chosen, false));
    if (robeLayer) { chosen.push(robeLayer); ids.push(robeLayer.id); }
  }
  // R-S36 — par grand froid, une maille sur la robe (cf. SEUIL_GRAND_FROID).
  if (
    !leviers?.sansReglesDeGrandFroid &&
    occasion !== "sport" &&
    weather.temp <= SEUIL_GRAND_FROID &&
    chosen.some((c) => c.cat === "robe") &&
    !chosen.some(estRobePull) &&
    !hasVeste &&
    !chosen.some((c) => c.cat === "pull" || c.cat === "veste")
  ) {
    const mailles = poolFor(["pull"], false).filter(
      (i) => i.cat === "pull" && !ids.includes(i.id) && !isColRoule(i) && (leviers?.blazerAvecSweat || blazerEtSweatCompatibles(i, chosen))
    );
    const maille = rand(harmoniser(candidatsCouleur(mailles, [], colo), chosen, false));
    if (maille) { chosen.push(maille); ids.push(maille.id); }
  }
  // R-B8 — superposition hauts/pulls_gilets (TOP_LAYER_CATS) : une 2e pièce
  // n'est ajoutée que si la 1ère (déjà choisie) est "base" et que la
  // candidate est "calque" — jamais 2 calques, jamais de calque en contexte
  // habillé sans validation manuelle (uniquement possible depuis le picker
  // manuel, pas ici), jamais non plus si une veste est déjà dans la tenue.
  // R-S34 (03/12/2026, signalé : « Avec un jean droit », look Date d'hiver de la Capsule, un t-shirt blanc sous le manteau ; demandé :
  // « il manque une pièce au-dessus du tee-shirt ») — un haut qui laisse les bras nus (hautBrasNus), à SEUIL_SOIREE_FRAICHE ou en
  // dessous, sans veste dans la tenue, reçoit TOUJOURS sa couche : la superposition R-B8 ci-dessous n'est plus tirée au hasard (35 %),
  // et vaut aussi en contexte habillé (un pull sur un t-shirt pour un rendez-vous). Le manteau ne compte pas : il s'ouvre et s'enlève.
  // Sans pull ni calque admis dans le pool, rien n'est forcé. Ni Sport ni Cocooning, comme la veste par temps frais.
  const coucheSurBrasNus =
    !leviers?.tshirtSansCouche &&
    !useRobe &&
    !hasVeste &&
    occasion !== "sport" &&
    occasion !== "cocooning" &&
    weather.temp <= SEUIL_SOIREE_FRAICHE &&
    primaryTop?.cat === "haut" &&
    hautBrasNus(primaryTop) &&
    !chosen.some((c) => c.cat === "pull");
  // R-S38 — UN PULL SUR LA CHEMISE (09/12/2026, signalé par la propriétaire : « dans le style Preppy je n'ai quasiment jamais eu de
  // chemise sous un pull, il faudrait le proposer davantage » ; arbitré le même jour : au bureau aussi, et plus souvent ailleurs).
  // Mesuré avant (audit chemise-sous-pull-preppy, homme Preppy) : 10 % des tenues, 0 % au bureau, en soirée et en événement — la
  // superposition y était interdite en contexte habillé et tirée à 35 % ailleurs. Quand le haut tiré est une chemise de base et qu'un
  // pull peut aller dessus (pullsSurChemise : maille, ni sweat ni col roulé, admise par les règles dures ; en contexte habillé, un
  // pull de rôle « base » seulement, jamais un calque ample — R-B8 le signalerait), la couche est tirée à PROBA_PULL_SUR_CHEMISE et
  // c'est un pull qui la fait, contexte habillé compris. Au-dessus de SEUIL_TROIS_COUCHES, une veste garde la priorité. Sans pull possible,
  // rien ne change. Le moteur ne connaît pas le style : tous les styles en profitent, la capsule Preppy la première parce qu'elle a
  // le plus de chemises.
  // TROIS COUCHES (09/12/2026, demandé le même jour : « une chemise sous un pull et au-dessus une veste et au-dessus un manteau ») :
  // à SEUIL_TROIS_COUCHES et en dessous, la veste n'empêche plus le pull ; il se glisse entre la chemise et la veste, et c'est alors
  // un pull de rôle « base » (une maille fine) ; en hiver (SEUIL_PULL_EPAIS), hors contexte habillé, un pull plus épais aussi. Le
  // manteau reste la pièce « Pour l'extérieur ».
  const PROBA_PULL_SUR_CHEMISE = 0.6;
  const hautDeBase = chosen.find((c) => TOP_LAYER_CATS.includes(c.cat));
  const hiverSousVeste = !leviers?.sansPullEpaisSousVeste && weather.temp <= SEUIL_PULL_EPAIS;
  const pullsSurChemise =
    !leviers?.sansPullSurChemise && !useRobe && (!hasVeste || (!leviers?.sansTroisCouches && weather.temp <= SEUIL_TROIS_COUCHES)) && hautDeBase && isShirtLike(hautDeBase) && rolePieceOf(hautDeBase) === "base" && occasion !== "sport"
      ? hardBase.filter(
          (i) =>
            i.cat === "pull" &&
            !chosen.some((c) => c.id === i.id) &&
            !isColRoule(i) &&
            !estSweat(i) &&
            ((!dressy && (!hasVeste || hiverSousVeste)) || rolePieceOf(i) === "base") &&
            // Sous une veste, hors hiver, un pull fin seulement.
            (!hasVeste || hiverSousVeste || !estPullEpais(i)) &&
            // Sous une veste, une maille FERMÉE seulement (un pull) : une maille ouverte — cardigan, gilet — prend la place de la veste
            // (cf. getOutfitsForItem, mailleOuverteParDessus), elle ne se glisse pas dessous.
            (!hasVeste || fermetureMaille(i) === "fermée") &&
            blazerEtSweatCompatibles(i, chosen) &&
            (leviers?.superpositionMaillesFermees === true || !(isClosedKnit(hautDeBase) && isClosedKnit(i)))
        )
      : [];
  if (pullsSurChemise.length && (coucheSurBrasNus || Math.random() < PROBA_PULL_SUR_CHEMISE)) {
    const pull = rand(harmoniser(candidatsCouleur(pullsSurChemise, [], colo), chosen, false));
    if (pull) { chosen.push(pull); ids.push(pull.id); }
  } else if (!pullsSurChemise.length && !useRobe && !hasVeste && (coucheSurBrasNus || Math.random() < 0.35)) {
    const firstLayer = chosen.find((c) => TOP_LAYER_CATS.includes(c.cat));
    if (firstLayer && rolePieceOf(firstLayer) === "base" && (!dressy || coucheSurBrasNus)) {
      // La base déjà choisie ancre l'occasion : le calque n'a pas à repasser
      // par le narrowing heuristique d'occasion (son vocabulaire propre —
      // gilet, cardigan — ne recoupe pas forcément les mots-clés de
      // l'occasion), seulement par les règles dures (hardBase).
      // R-B10 (correctif 21/08/2026, signalé : "Chemise blanche" + "Chemise
      // oversize en lin" superposées) — evaluateBlocking() signale déjà deux
      // chemises/chemisiers ensemble, mais rien ne l'empêchait ici en amont :
      // la génération automatique est censée éviter ces combinaisons, pas
      // seulement les signaler après coup.
      const layerCandidates = hardBase.filter(
        (i) =>
          TOP_LAYER_CATS.includes(i.cat) &&
          !chosen.some((c) => c.id === i.id) &&
          // Un pull est superposable quelle que soit sa coupe (arbitrage
          // éditorial du 31/08/2026 : « un pull de coupe fine peut être proposé
          // par-dessus une chemise »). Le rôle "calque" reste la condition pour
          // un `haut` — un t-shirt ne se porte pas par-dessus une chemise, et
          // NEVER_LAYER_RE continue de l'en empêcher.
          //
          // Mesuré avant ouverture (audit pull-contrat, même exécution, 12 800
          // tenues par bras) : mortalité des pulls 53 -> 0, zéro nouvelle pièce
          // morte, couverture d'occasion 320/320 inchangée, violations de règles
          // dures 18,6 % contre 18,6 %, R-B9 à zéro, composition des tenues
          // inchangée. Aucun coût mesuré.
          //
          // Ce commentaire a d'abord affirmé « R-B8 et R-B5 en BAISSE ». RETIRÉ :
          // les bras de cette mesure ne partageaient pas leur flux aléatoire, et
          // ces deux écarts (696 -> 637, 15 -> 10) sont trop petits pour être
          // distingués du bruit. L'audit sème désormais ses tirages ; les cinq
          // constats ci-dessus, eux, tiennent — le premier parce qu'avant cette
          // ligne aucun chemin de code n'existait, donc la probabilité était
          // exactement nulle, et les autres parce qu'ils saturent ou portent sur
          // des écarts d'un ordre de grandeur.
          (rolePieceOf(i) === "calque" || (i.cat === "pull" && leviers?.pullNonSuperposable !== true)) &&
          !(isShirtLike(firstLayer) && isShirtLike(i)) &&
          // Col roulé : jamais posé par-dessus un haut (02/10/2026).
          !isColRoule(i) &&
          // R-B27 : jamais un sweat avec un blazer.
          (leviers?.blazerAvecSweat || blazerEtSweatCompatibles(i, chosen)) &&
          // R-S29 possible (04/12/2026) : pas de couche de sport quand aucune paire admise ne va avec elle.
          (leviers?.chaussuresLibresAvecSport || leviers?.sportPossibleIgnore || occasion === "sport" || !vetementDeSport(i) || sportChausse()) &&
          // Mailles fermées — règle active par défaut (arbitrage 31/08/2026).
          (leviers?.superpositionMaillesFermees === true || !(isClosedKnit(firstLayer) && isClosedKnit(i)))
      );
      const layer = rand(harmoniser(candidatsCouleur(layerCandidates, [], colo), chosen, false));
      if (layer) { chosen.push(layer); ids.push(layer.id); }
    }
  }
  // BASE SOUS UN CALQUE SEUL (02/10/2026, signalé : une tenue 100 % capsule — chemise
  // oversize, pantalon, mules — affichait « Un débardeur ou un t-shirt dessous
  // compléterait cette tenue »). Quand le seul haut tiré est un calque (R-S12), le
  // moteur pose lui-même un haut de base dessous, parmi les pièces déjà admises par
  // les règles dures (météo, occasion, R-B10 : jamais deux chemises). Sans haut de
  // base dans le pool, rien n'est forcé : la suggestion R-S12 reste le repli.
  if (!useRobe && !dressy) {
    const hautsDeLaTenue = chosen.filter((c) => TOP_LAYER_CATS.includes(c.cat));
    if (hautsDeLaTenue.length === 1 && rolePieceOf(hautsDeLaTenue[0]) === "calque") {
      const baseCandidates = hardBase.filter(
        (i) =>
          i.cat === "haut" &&
          rolePieceOf(i) === "base" &&
          !chosen.some((c) => c.id === i.id) &&
          !(isShirtLike(hautsDeLaTenue[0]) && isShirtLike(i)) &&
          // R-B27 : jamais un sweat avec un blazer.
          (leviers?.blazerAvecSweat || blazerEtSweatCompatibles(i, chosen))
      );
      const base = rand(harmoniser(candidatsCouleur(baseCandidates, [], colo), chosen, false));
      if (base) { chosen.push(base); ids.push(base.id); }
    }
  }
  // R-B18 (nouveau 21/08/2026, "en été si la température est en dessous du
  // min pour un débardeur, il faut porter un gilet dessus") : le haut/la
  // robe retenu(e) plus haut peut être sous son propre meteo_min_temp — cas
  // rare, seulement quand poolFor() a dû recourir à son repli météo faute
  // d'alternative. Compensation en dernier ressort, après les superpositions
  // probabilistes ci-dessus (veste, robeLayer, R-B8) : si l'une d'elles a
  // déjà ajouté une pièce calque/veste/manteau, la pièce est déjà couverte.
  // Sinon, on cherche explicitement un gilet/cardigan/pull calque ou une
  // veste/manteau dont le propre meteo_min_temp couvre la météo du jour, et
  // on l'ajoute d'office — jamais laissé tel quel silencieusement. Si
  // aucune pièce compatible n'existe dans le pool, signalé via missingCats
  // ("chaud"), même mécanisme que pour un bas manquant.
  let missingWarmth = false;
  if (primaryTop && primaryTop.meteoMinTemp != null && weather.temp < primaryTop.meteoMinTemp) {
    const alreadyCompensated = chosen.some(
      (c) => c.id !== primaryTop!.id && (c.cat === "pull" || OUTERWEAR_CATS.includes(c.cat))
    );
    if (!alreadyCompensated) {
      const compensationCandidates = hardBaseNoTemp.filter((i) => {
        if (chosen.some((c) => c.id === i.id)) return false;
        // R-B27 : jamais un blazer avec un sweat.
        if (!leviers?.blazerAvecSweat && !blazerEtSweatCompatibles(i, chosen)) return false;
        // R-B26 : sur une robe pull, la compensation du froid est une veste ou un manteau, jamais un gilet.
        const isCalquePull = i.cat === "pull" && rolePieceOf(i) === "calque" && !chosen.some(estRobePull);
        if (!isCalquePull && !OUTERWEAR_CATS.includes(i.cat)) return false;
        return i.meteoMinTemp == null || weather.temp >= i.meteoMinTemp;
      });
      const compensation = rand(harmoniser(compensationCandidates, chosen, false));
      if (compensation) { chosen.push(compensation); ids.push(compensation.id); }
      else missingWarmth = true;
    }
  }
  // R-S30, en fin de composition : les couches ajoutées hors de pick() (maille, gilet, veste, manteau, collants) suivent la même règle.
  // Une tenue de sport stricte garde ses vêtements de sport et perd les autres couches ; les collants (qui vont sous une jupe, une robe,
  // un short) n'y ont pas de place.
  if (!leviers?.sportAvecNonSport && chosen.some((c) => estVetement(c) && tenueDeSport(c))) {
    const horsSport = chosen.filter((c) => (estVetement(c) && !vaAvecLeSport(c)) || c.accessoireType === "Collants");
    for (const c of horsSport) {
      chosen.splice(chosen.indexOf(c), 1);
      const k = ids.indexOf(c.id);
      if (k >= 0) ids.splice(k, 1);
    }
  }
  // R-S25 : aucune paire habillée pour une soirée, alors que le pool a des chaussures — signalé comme un manque, plus bas.
  let paireHabilleeManquante = false;
  // R-S29 : un vêtement de sport sans aucune paire de baskets dans le pool — signalé comme un manque, plus bas.
  let basketsManquantes = false;
  // R-S35 : aucune paire chaude par grand froid, alors que le pool a des chaussures — signalé comme un manque, plus bas.
  let paireChaudeManquante = false;
  /*
   * R-B22 bis — DES SANDALES À TALONS EN SOIRÉE D'HIVER, AVEC DES COLLANTS (11/12/2026, ARBITRAGE ÉDITORIAL de la propriétaire : « les
   * sandales peuvent se porter en hiver lors d'une soirée avec des collants », puis : « collants si avec jupe, sinon pantalon »). Sous
   * 15°, en soirée, pour une femme : les sandales à talons NOIRES du pool (« si les sandales ne sont pas noires, n'applique pas la
   * règle ») reviennent parmi les paires possibles, malgré R-B22 et la saison.
   * Choisies avec une robe ou une jupe, elles partent avec des collants (ci-dessous ; R-B19 les réserve à ces pièces) ; avec un pantalon,
   * sans. Jamais sous la pluie (R-B21).
   */
  const sandalesAvecCollants =
    !leviers?.sansSandalesAvecCollants && gender === "femme" && occasion === "soiree" && weather.temp < SEUIL_CHAUSSURES_D_ETE && !isRainy(weather);
  const robeOuJupe = () => chosen.some((c) => c.cat === "robe" || c.cat === "jupe");
  const sh = (() => {
    // Les baskets sont déjà exclues en amont si l'occasion est habillée (R-B6, hardCategoryFilter).
    let shoePool = poolFor(["chaussures"], true).filter((i) => i.cat === "chaussures");
    if (sandalesAvecCollants) {
      // Noires seulement (11/12/2026, précisé : « si les sandales ne sont pas noires, n'applique pas la règle »).
      const sandales = poolUnivers.filter((i) => estSandaleNoireAtalons(i) && !shoePool.some((x) => x.id === i.id));
      shoePool = [...shoePool, ...sandales];
    }
    // R-S20 — par forte chaleur, pas de chaussures fermées et chaudes s'il reste une autre paire. Avant la préférence de l'occasion.
    if (!leviers?.sansChaussuresLegeresParLaChaleur) shoePool = chaussuresPourLaChaleur(shoePool, weather);
    // Les paires avant les préférences d'occasion (R-S35, 04/12/2026) : par grand froid, une bottine passe devant une préférence molle.
    const shoePoolAvantPreferences = shoePool;
    // Préférence de style par occasion (R-S16, recette 20/08/2026) — ex.
    // talons favorisés pour une soirée habillée (ex-« Sortie festive ») (cf. OCCASION_STYLE_PREFS) —
    // n'écarte rien, juste une inclination si ça laisse au moins une option
    // (même esprit que R-S10/R-B15/R-B16).
    const shoeTypePrefs = (soireeHabilleeTirage ? PREFS_SOIREE_HABILLEE : occasion === "travail_formel" && workMode === "Entretien" ? PREFS_ENTRETIEN : OCCASION_STYLE_PREFS[occasion])?.shoeTypes;
    if (shoeTypePrefs?.length) {
      const styled = shoePool.filter((i) => i.shoeType && shoeTypePrefs.includes(i.shoeType));
      if (styled.length) shoePool = styled;
    }
    // R-S24 (30/10/2026, demandé : « pour les soirées ou cérémonies, privilégie des talons pour les femmes ») — une paire À TALONS
    // d'abord, s'il y en a une : escarpins, sandales à talons, slingbacks (les mules, parfois plates, n'en sont pas). Soirée, toutes
    // déclinaisons, et cérémonie ; un profil femme seulement. Molle : jamais une catégorie vidée.
    if (gender === "femme" && (occasion === "soiree" || occasion === "evenement_perso") && !leviers?.sansTalonsEnSoiree) {
      const talons = shoePool.filter((i) => i.shoeType && CHAUSSURES_A_TALONS.includes(i.shoeType));
      if (talons.length) shoePool = talons;
    }
    // R-S25 (01/11/2026, demandé) — en soirée, une femme reçoit des chaussures HABILLÉES (chaussureHabillee), sinon aucune : la tenue
    // signale alors la paire manquante (missingCats « chaussures »), plutôt que des baskets ou des mocassins. Dure, contrairement à R-S24.
    if (gender === "femme" && occasion === "soiree" && !leviers?.sansChaussuresHabilleesEnSoiree) {
      shoePool = shoePool.filter(chaussureHabillee);
      paireHabilleeManquante = shoePool.length === 0;
    }
    // R-S19 — en Voyage, les baskets d'abord (« même en chaussures, comme des baskets »), puis la liste confort ci-dessus. Molle.
    if (occasion === "voyage" && !leviers?.sansConfortVoyage) {
      const baskets = shoePool.filter((i) => i.shoeType === "Baskets" || formalityOf(i) === 0);
      if (baskets.length) shoePool = baskets;
    }
    // R-S29 (20/11/2026, demandé : « pas de pantalon de sport ou de haut de sport avec des chaussures autres que des baskets ») — un haut,
    // une maille ou un bas de sport (vetementDeSport : formalité 0, ou nommé jogging, sweat, legging, running…) part avec des baskets
    // (baskets ou chaussure de sport, formalité 0). Dure, comme R-S25 : sans baskets, aucune paire, et la tenue le signale (missingCats
    // « chaussures ») — jamais des derbies sous un jogging. Toutes occasions ; la veste et le manteau ne déclenchent pas la règle.
    // À la maison (Télétravail, Cocooning), les chaussons conviennent aussi (chaussureAvecSport, précisé le 20/11/2026).
    if (!leviers?.chaussuresLibresAvecSport && chosen.some((c) => (TOP_LAYER_CATS.includes(c.cat) || BOTTOMS.includes(c.cat)) && vetementDeSport(c))) {
      shoePool = shoePool.filter(chaussureAvecSport);
      if (!shoePool.length) basketsManquantes = true;
    }
    // R-S32 (01/12/2026, signalé : « Les cuissardes ne sont pas compatibles avec des pantalons ! Que des shorts ou jupes ou robes
    // courtes ») — des cuissardes (estCuissarde) ne partent qu'avec un bas court : short, jupe ou robe courte, combishort
    // (cuissardesPossibles, forme.ts). Dure, comme R-S29 : jamais relâchée ; les autres paires restent.
    if (!leviers?.cuissardesAvecToutBas && !cuissardesPossibles(chosen)) shoePool = shoePool.filter((i) => !estCuissarde(i));
    // R-S42 (16/12/2026, demandé : « propose des bottes hautes classiques, surtout avec des jupes ou des robes. Pas de bottes hautes avec
    // des pantalons. Ou des shorts + collants ») — jamais avec un pantalon, un jean ou une combinaison pantalon (dure, comme R-S32) ; avec
    // une jupe, une robe ou un short, sous SEUIL_COLLANT_SANS_BORNE (15°, la température des collants), elles passent devant les autres
    // paires une fois sur deux (PROBA_BOTTES_HAUTES) : proposées souvent, sans que chaque tenue en porte. Mesurée par le levier
    // `sansBottesHautes`, qui reproduit l'avant.
    if (!leviers?.sansBottesHautes) {
      if (portePantalon(chosen)) shoePool = shoePool.filter((i) => !estBotteHaute(i));
      else if (weather.temp < SEUIL_COLLANT_SANS_BORNE && chosen.some((c) => c.cat === "jupe" || c.cat === "robe" || c.cat === "short")) {
        const hautes = shoePool.filter(estBotteHaute);
        if (hautes.length && Math.random() < PROBA_BOTTES_HAUTES) shoePool = hautes;
      }
    }
    // R-S35 — par grand froid, des bottines ou des bottes (cf. SEUIL_GRAND_FROID).
    if (!leviers?.sansReglesDeGrandFroid && weather.temp <= SEUIL_GRAND_FROID && occasion !== "sport" && !estContexteMaison(occasion, workMode)) {
      // Dans les paires retenues ; sinon dans celles d'avant les préférences d'occasion (relevé à la recette du 04/12/2026 : en Voyage,
      // la préférence pour les baskets (R-S19) ne laissait aucune bottine, et la tenue partait sans chaussures). Les cuissardes restent
      // soumises à R-S32.
      const molle = (gender === "femme" && occasion === "soiree") || chosen.some((c) => (TOP_LAYER_CATS.includes(c.cat) || BOTTOMS.includes(c.cat)) && vetementDeSport(c));
      // Le repli ne joue que hors des règles dures R-S25 et R-S29 (molle) : il ne les contourne jamais.
      let chaudes = shoePool.filter(estChaussureDeGrandFroid);
      if (!chaudes.length && !molle)
        chaudes = shoePoolAvantPreferences.filter((i) => estChaussureDeGrandFroid(i) && (leviers?.cuissardesAvecToutBas || cuissardesPossibles(chosen) || !estCuissarde(i)));
      if (chaudes.length || !molle) {
        if (!chaudes.length && shoePool.length) paireChaudeManquante = true;
        shoePool = chaudes;
      }
    }
    // R-S28 — en Rendez-vous · Activité, des chaussures décontractées d'abord (baskets, ballerines, mocassins…, jamais l'escarpin). Molle.
    if (decontracteEnActivite) {
      const decontractees = shoePool.filter((i) => formalityOf(i) <= 1);
      if (decontractees.length) shoePool = decontractees;
    }
    const picked = rand(harmoniser(shoePool, chosen, true));
    if (picked) chosen.push(picked);
    return picked;
  })();
  if (sh) ids.push(sh.id);
  // R-B22 bis — des sandales à talons sous 15° avec une robe ou une jupe : des collants (une seule paire, comme R-B19). Avec un pantalon, rien.
  if (sh && sandalesAvecCollants && estSandaleNoireAtalons(sh) && robeOuJupe() && !chosen.some((c) => c.cat === "accessoire" && c.accessoireType === "Collants")) {
    const tousCollants = pool.filter((i) => i.cat === "accessoire" && i.accessoireType === "Collants");
    const aLaTemperature = tousCollants.filter((i) => (i.meteoMinTemp == null || weather.temp >= i.meteoMinTemp) && (i.meteoMaxTemp == null || weather.temp <= i.meteoMaxTemp));
    const collant = rand(harmoniser(aLaTemperature.length ? aLaTemperature : tousCollants, chosen, false));
    if (collant && !ids.includes(collant.id)) {
      chosen.push(collant);
      ids.push(collant.id);
    }
  }
  // Bijou/accessoire restent facultatifs (recette 19/08/2026, sac passé
  // essentiel le 22/08/2026 — cf. plus bas) : le contexte influence leur
  // probabilité sans jamais devenir une obligation (accessoryProbabilities
  // ci-dessus) — bijoux/accessoires habillés plus pertinents pour une
  // cérémonie.
  const accProb = accessoryProbabilities(occasion, workMode);
  // Sac désormais essentiel (recette 22/08/2026, "pour chaque tenue
  // recommandée sauf télétravail et cocooning je devrais avoir un sac") —
  // essential=true, comme haut/bas/chaussures. Pas de garde explicite sur
  // le contexte "à la maison" : applySportCocooningFilter (R-B14) a déjà
  // vidé la catégorie sac du pool pour Cocooning/Télétravail, donc pick()
  // n'y renvoie naturellement rien. En Sport, applySportCocooningFilter
  // restreint déjà les candidats aux seuls Sac de sport (R-B11).
  const sac = pick(["sac"], true);
  if (sac && !ids.includes(sac.id)) ids.push(sac.id);
  // Gourde systématique en Sport (décidé 26/08/2026) — jamais probabiliste,
  // même esprit que la veste forcée d'un entretien avec chemise (cf.
  // forceEntretienVeste) : la gourde est fonctionnelle, pas un accessoire
  // esthétique tiré au sort. Hors harmonize() délibérément — en mode
  // facultatif, l'harmonisation couleur peut omettre la pièce sur un simple
  // conflit de teinte, ce qui casserait la garantie ; une gourde n'a pas à
  // s'accorder à la tenue. Déjà exclue de toutes les autres occasions par
  // applySportCocooningFilter, et retirée du tirage facultatif ci-dessous
  // pour ne jamais en proposer deux.
  if (occasion === "sport") {
    const gourde = rand(poolFor(["accessoire"]).filter((i) => i.cat === "accessoire" && i.accessoireType === "Gourde"));
    if (gourde && !ids.includes(gourde.id)) { chosen.push(gourde); ids.push(gourde.id); }
  }
  if (Math.random() < accProb.bijou) {
    const bijou = pick(["bijou"], false);
    if (bijou && !ids.includes(bijou.id)) ids.push(bijou.id);
  }
  if (Math.random() < accProb.accessoire) {
    // R-B19 — les collants ne se portent qu'avec une robe, une jupe ou un
    // short (jamais avec un pantalon/jean) : exclus du tirage sinon, sans
    // affecter les autres accessoires. La température reste prise en compte
    // séparément par le filtre générique meteo_min_temp/meteo_max_temp
    // (déjà appliqué à toutes les catégories, cf. hardCategoryFilter) — à
    // renseigner sur l'article Collants côté catalogue pour l'exclure par
    // temps chaud, quelle que soit la pièce du bas choisie.
    // R-B19 : useRobe seul ne suffit plus à autoriser les collants — il
    // couvre désormais aussi la combinaison (jambes déjà couvertes, cf.
    // plus haut), qui ne doit pas en déclencher.
    const hasRobeJupeOuShort = primaryTop?.cat === "robe" || chosen.some((c) => c.cat === "jupe" || c.cat === "short");
    // UNE SEULE PAIRE DE COLLANTS (19/11/2026, signalé sur l'accueil : « pourquoi on a deux collants ici ? ») : R-B19 en a déjà posé une
    // par le froid (needsCollant, plus haut) ; le tirage facultatif n'en ajoute pas une seconde.
    const collantsDejaLa = chosen.some((c) => c.cat === "accessoire" && c.accessoireType === "Collants");
    const accessoireBase = poolFor(["accessoire"]).filter(
      (i) =>
        i.cat === "accessoire" &&
        (hasRobeJupeOuShort || i.accessoireType !== "Collants") &&
        (!collantsDejaLa || i.accessoireType !== "Collants") &&
        // En Sport, la gourde est déjà ajoutée systématiquement ci-dessus.
        (occasion !== "sport" || i.accessoireType !== "Gourde") &&
        // R-S22 (30/10/2026, demandé : « pour les tenues cocooning pas besoin de pousser une écharpe en accessoire ») — l'occasion
        // Cocooning seule : le Télétravail, autre contexte « maison », n'a pas été instruit (règle d'audit, point 7).
        (occasion !== "cocooning" || leviers?.echarpeEnCocooning || i.accessoireType !== "Écharpe") &&
        // R-S39 : la cravate a son propre tirage, ci-dessous — jamais l'accessoire facultatif d'une tenue quelconque.
        i.accessoireType !== "Cravate" &&
        // R-S41 : des chaussettes seulement dans une association de style, ci-dessous (le Sport garde les siennes, R-B11).
        (occasion === "sport" || !estChaussettes(i))
    );
    // Foulard, écharpe : près du visage (candidatsCouleur ; sans colorimétrie, liste inchangée).
    const ac = rand(harmoniser(candidatsCouleur(accessoireBase, [], colo), chosen, false));
    if (ac) chosen.push(ac);
    if (ac && !ids.includes(ac.id)) ids.push(ac.id);
  }

  // R-S39 — LA CRAVATE DES TENUES HABILLÉES (09/12/2026, signalé par la propriétaire : « il manque des cravates pour les tenues
  // habillées de l'homme comme accessoires » ; arbitré le même jour : Bureau, Événement, Soirée et Rendez-vous). Elle ne se porte
  // qu'avec une chemise (isShirtLike : jamais un t-shirt, un polo, un col roulé), dans une tenue habillée (dressy, donc un Rendez-vous
  // habillé seulement), hors Télétravail (R-B18 retire déjà les accessoires). Une seule, tirée à part de l'accessoire facultatif, aux
  // couleurs de la tenue. Le moteur ne lit pas le genre ici : seules les capsules et dressings qui ont une cravate en reçoivent une.
  const PROBA_CRAVATE: Partial<Record<OccasionKey, number>> = { travail_formel: 0.5, evenement_perso: 0.6, soiree: 0.4, date: 0.3 };
  const probaCravate = PROBA_CRAVATE[occasion] ?? 0;
  if (!leviers?.sansCravate && probaCravate > 0 && dressy && !useRobe && chosen.some((c) => c.cat === "haut" && isShirtLike(c)) && !chosen.some((c) => c.accessoireType === "Cravate")) {
    const cravates = poolFor(["accessoire"]).filter((i) => i.cat === "accessoire" && i.accessoireType === "Cravate" && !ids.includes(i.id));
    if (cravates.length && Math.random() < probaCravate) {
      const cravate = rand(harmoniser(candidatsCouleur(cravates, [], colo), chosen, false));
      if (cravate) { chosen.push(cravate); ids.push(cravate.id); }
    }
  }

  // R-S41 — DES CHAUSSETTES QUI APPORTENT QUELQUE CHOSE AU STYLE (11/12/2026, arbitré par la propriétaire : « il faut que ça apporte
  // quelque chose au style » ; « pour le style créatif, on peut avoir des chaussettes originales »). Jamais au hasard : seulement dans
  // l'une des cinq associations ci-dessous, avec les chaussettes que la capsule a retenues pour le style du profil (SelectionStrategy.
  // chaussettes). Jamais au travail, en sport ni à la maison.
  if (!leviers?.sansChaussettes && sh && !["travail_formel", "sport", "cocooning"].includes(occasion) && !estContexteMaison(occasion, workMode)) {
    const paire = chaussettesAssociees({ chaussure: sh, tenue: chosen, pool: pool.filter((i) => estChaussettes(i) && !ids.includes(i.id)), gender, temp: weather.temp, occasion, interieurFestif, sauf: leviers?.chaussettesSansAssociations });
    if (paire) {
      chosen.push(paire);
      ids.push(paire.id);
    }
  }

  // Sac/bijou désormais facultatifs (recette 19/08/2026) : leur absence
  // n'est plus jamais signalée comme un manque, seuls les éléments
  // structurants (haut+bas/robe, chaussures) le sont.
  const missingCats: (CategoryKey | "bas" | "chaud")[] = [];
  if (!useRobe) {
    if (!hasCat(["haut"])) missingCats.push("haut");
    if (!hasCat(BOTTOMS)) missingCats.push("bas");
  }
  if (!hasCat(["chaussures"]) || paireHabilleeManquante || basketsManquantes || paireChaudeManquante) missingCats.push("chaussures");
  if (missingWarmth) missingCats.push("chaud");

  return { ids: Array.from(new Set(ids)), missingCats, occasionRelachee };
}

/**
 * Repli progressif de formalité (nouveau 21/08/2026, décidé) : le
 * niveau_formalite ciblé par l'occasion est une CIBLE, pas une condition
 * bloquante — quand aucune tenue complète (haut+bas, ou robe/combinaison)
 * n'existe au palier idéal, on redescend d'un palier et on relance TOUTE
 * la génération (pas seulement la pièce en défaut), jusqu'à trouver une
 * tenue complète ou épuiser les paliers autorisés par FORMALITY_FALLBACK_CHAIN
 * (décontracté et sport n'ont aucun repli). Les autres critères (genre,
 * saison, météo, occasion, style, règles de composition...) restent
 * intacts à chaque palier — seul niveau_formalite change, via
 * formalityOverride passé à generateOutfit. Remplace le patch posé plus
 * tôt le même jour (haut/veste/bas assouplis séparément, un seul palier) :
 * ici la formalité redescend pour LA TENUE ENTIÈRE en une fois, jamais
 * pièce par pièce, pour éviter de dupliquer la même règle à deux endroits.
 */
const FORMALITY_FALLBACK_CHAIN: Record<number, number[]> = {
  // LE REPLI PASSE PAR LE CASUAL CHIC (11/11/2026, validé : « applique le repli »). Mesuré sur le catalogue reclassé (audit niveau-2,
  // exécution n° 4, variante D, même pool) : les tenues de bureau, de soirée et d'événement qui retombaient au décontracté passent de
  // 14 à 17 % à 0 % chez les femmes, de 28,6 % à 14,3 % chez les hommes ; aucun autre effet mesuré (tenue trouvée 100 %, palier
  // demandé inchangé, quotidien et voyage non concernés). Avant : 4 → [4, 3, 1], 3 → [3, 1].
  4: [4, 3, 2, 1], // habillé -> business_casual -> casual chic -> décontracté
  3: [3, 2, 1], // business_casual -> casual chic -> décontracté
  // Casual chic / smart casual (11/11/2026) : aucune occasion ne le demande ; s'il est demandé, repli sur le décontracté.
  2: [2, 1],
  1: [1], // décontracté : aucun repli
  0: [0], // sport : aucun repli
};

/** Une tenue a un socle vestimentaire valide : haut+bas, ou une pièce robe/combinaison — jamais seulement chaussures/accessoires (section 5, "lunettes + mocassins ≠ tenue valide"). */
/**
 * La tenue a-t-elle un socle — haut + bas, ou robe / combinaison ? Même règle
 * que le moteur (hasCoreOutfit), sur des pièces déjà résolues. Exportée pour
 * que l'affichage ne présente jamais comme « prête » une tenue réduite à un
 * sac (recette du 26/09/2026).
 */
export function tenueAUnSocle(items: Item[]): boolean {
  // Un pull de rôle « base » sur un bas est une tenue (R-S37, 04/12/2026 ; R-B9 l'accepte depuis le 26/08/2026).
  return hasCoreOutfit(
    items.map((i) => i.id),
    items,
    { pullCommeHautPrincipal: "base" }
  );
}

function hasCoreOutfit(ids: number[], pool: Item[], leviers?: LeviersMesure): boolean {
  const items = ids.map((id) => pool.find((p) => p.id === id)).filter((p): p is Item => Boolean(p));
  if (items.some((i) => i.cat === "robe" || i.cat === "combinaison")) return true;
  // Second verrou de P1, distinct du tirage lui-même : sans le levier, un
  // socle "pull + bas" n'est PAS reconnu comme une tenue valide, donc
  // attemptCoreOutfit le rejette et retente jusqu'à retomber sur un haut ou
  // une robe. Mesurer P1 sans ouvrir aussi ce point ne mesure pas P1 : cela
  // mesure son échec, et déplace massivement la composition vers la robe.
  const ouverturePull = leviers?.pullCommeHautPrincipal;
  const estSocle = (i: Item) =>
    i.cat === "haut" ||
    (i.cat === "pull" && (ouverturePull === "tous" || (ouverturePull === "base" && rolePieceOf(i) === "base")));
  return items.some(estSocle) && items.some((i) => BOTTOMS.includes(i.cat));
}

export interface GeneratedOutfitWithFallback extends GeneratedOutfit {
  /** Palier de formalité initialement visé par l'occasion (0 sport / 1 décontracté / 2 casual chic / 3 business_casual / 4 habillé). */
  requestedFormality: number;
  /** Palier effectivement utilisé pour produire cette tenue. */
  resolvedFormality: number;
  /** true si resolvedFormality < requestedFormality — badge "Meilleure alternative" côté UI plutôt que "Recommandé". */
  formalityDowngraded: boolean;
  /** true si aucun palier autorisé n'a permis de constituer une tenue complète — ids vide volontairement, état vide à afficher côté UI plutôt qu'une tenue chaussures/accessoires seuls. */
  noCompleteOutfit: boolean;
  /** Raison structurée de l'échec (cf. OutfitFailureReason) — toujours défini quand noCompleteOutfit est true, jamais sinon. */
  reason?: OutfitFailureReason;
}

/**
 * Nombre de tirages retentés par palier avant d'abandonner ce palier
 * (correctif 23/08/2026, signalé : "Travail / Bureau" resté vide malgré une
 * combinaison réelle explicitement éligible et une capsule bien fournie,
 * après plusieurs correctifs qui réglaient chacun un vrai problème sans
 * jamais être la cause de CE symptôme précis) — useRobe (plus bas dans
 * generateOutfit) ne tente le chemin robe/combinaison qu'un tirage sur 2,5
 * en moyenne (Math.random() < 0.4). Un seul appel par palier, comme avant ce
 * correctif, faisait donc échouer ~60% du temps un pool où SEUL ce chemin
 * est valide (aucun haut+bas complet) — un pur coup de malchance, jamais un
 * problème de règles. Même esprit que getOutfitsForItem (30 tentatives) :
 * aucune règle relâchée, seulement assez d'essais pour que le hasard
 * n'invente pas un échec qui n'existe pas dans les données.
 */
const MAX_ATTEMPTS_PER_TIER = 20;

function attemptCoreOutfit(
  pool: Item[],
  weather: Weather,
  occasion: OccasionKey,
  workMode: WorkMode,
  dateContext: DateContext,
  preferredHexes: string[],
  gender: "femme" | "homme" | null,
  formalityOverride: number,
  capsuleSeason?: CapsuleSeason | null,
  leviers?: LeviersMesure,
  colorimetrie?: ColorimetrieMoteur | null,
  soireeHabillee = false,
  interieurFestif = false
): GeneratedOutfit {
  let result = generateOutfit(pool, weather, occasion, workMode, dateContext, preferredHexes, gender, formalityOverride, undefined, capsuleSeason, leviers, colorimetrie, soireeHabillee, interieurFestif);
  for (let attempt = 1; attempt < MAX_ATTEMPTS_PER_TIER && !hasCoreOutfit(result.ids, pool, leviers); attempt++) {
    result = generateOutfit(pool, weather, occasion, workMode, dateContext, preferredHexes, gender, formalityOverride, undefined, capsuleSeason, leviers, colorimetrie, soireeHabillee, interieurFestif);
  }
  return result;
}

export function generateOutfitWithFallback(
  pool: Item[],
  weather: Weather,
  occasion: OccasionKey,
  workMode: WorkMode = "Présentiel",
  dateContext: DateContext = "Verre",
  preferredHexes: string[] = [],
  gender: "femme" | "homme" | null = null,
  /**
   * Saison de la capsule dont `pool` est issu, quand il en existe une
   * (correctif 29/08/2026, défaut démontré). Le référentiel SAISONNIER vient
   * alors de la capsule, jamais de la température : `representativeWeatherFor`
   * dérive son bucket de la température (16 °C au printemps -> "Automne /
   * Hiver" via weatherSeasonBucket, seuil 20), tandis que la capsule Printemps
   * est bâtie sur "Printemps / Été" (capsuleSeasonBucket). Le filtre ci-dessous
   * écartait donc 20,4 % de la capsule de printemps, pour les dix occasions.
   *
   * La météo continue de gouverner tout le reste — température, bornes
   * meteo_min_temp/meteo_max_temp, pluie, soleil : une pièce de la bonne
   * saison mais hors de ses bornes thermiques reste exclue. Non renseigné,
   * le comportement météo d'origine est strictement conservé (tenue du jour).
   */
  capsuleSeason?: CapsuleSeason | null,
  /** Leviers de mesure — inertes par défaut, cf. LeviersMesure. */
  leviers?: LeviersMesure,
  /** Colorimétrie du profil — cf. generateOutfit ; non renseignée, comportement d'origine. */
  colorimetrie?: ColorimetrieMoteur | null,
  /** Soirée « habillée » (palier 4, cf. soireeHabillee dans occasions.ts) : sans effet hors de l'occasion « soiree ». */
  soireeHabillee = false,
  /** Une fête en intérieur (édition fêtes, 11/12/2026) : des sandales à talons noires restent possibles l'hiver — cf. generateOutfit. */
  interieurFestif = false
): GeneratedOutfitWithFallback {
  // R-S37 — UN PULL COMME HAUT PRINCIPAL PAR TEMPS FROID (04/12/2026, relevé à la recette homme Minimaliste + Casual chic d'hiver, puis
  // choisi par la propriétaire : « 1 ») : la capsule n'avait que des t-shirts et un sweat comme hauts, de formalité 1 ; les pulls (col
  // V, col roulé : formalité 2) ne pouvaient pas être le haut principal ; en Travail, Rendez-vous et Cérémonie, sous 6°, la tenue
  // retombait sur un palier abaissé. Sous SEUIL_MANTEAU (12°, la saison du manteau), un pull de rôle « base » peut être le haut
  // principal : l'ouverture P1 « base », mesurée le 31/08/2026 sans violation de R-B9 (un cardigan, « calque », reste exclu).
  // ARBITRAGE ÉDITORIAL sur le seuil : 12°, à confirmer.
  if (!leviers?.pullCommeHautPrincipal && !leviers?.sansPullHautPrincipalParLeFroid && weather.temp <= SEUIL_MANTEAU)
    leviers = { ...leviers, pullCommeHautPrincipal: "base" };
  const requestedFormality = leviers?.plancher ?? (occasion !== "all" ? effectiveFormality(occasion, workMode, dateContext, soireeHabillee) : 0);
  const chain = leviers?.chaineDeRepli?.[requestedFormality] ?? FORMALITY_FALLBACK_CHAIN[requestedFormality] ?? [requestedFormality];
  for (const tier of chain) {
    const result = attemptCoreOutfit(pool, weather, occasion, workMode, dateContext, preferredHexes, gender, tier, capsuleSeason, leviers, colorimetrie, soireeHabillee, interieurFestif);
    if (hasCoreOutfit(result.ids, pool, leviers)) {
      return { ...result, requestedFormality, resolvedFormality: tier, formalityDowngraded: tier !== requestedFormality, noCompleteOutfit: false };
    }
  }
  // Section 7 — aucun palier autorisé n'a produit de tenue complète :
  // jamais afficher une fausse combinaison chaussures/accessoires seuls,
  // ids vide pour que l'UI affiche un état vide explicite.
  //
  // Raison structurée (recette 22/08/2026, brief design "empty state" —
  // remplace le message générique unique par un message pertinent à la
  // cause réelle, sans jamais inventer un diagnostic côté frontend) :
  // dérivée de deux vérifications bon marché, jamais une réécriture du
  // moteur.
  // 1. missing_required_category : le pool n'a structurellement AUCUN
  //    haut+bas ni robe/combinaison, indépendamment de tout filtre —
  //    il manque une catégorie indispensable, pas juste une pièce adaptée
  //    à cette occasion précise.
  // 2. formality_gap : sinon, une sonde à formalité 0 (jamais tentée par
  //    FORMALITY_FALLBACK_CHAIN pour une occasion non-sport, par choix
  //    produit délibéré) — si elle réussit, le seul obstacle réel était le
  //    plancher de formalité, pas une absence de pièces.
  // 3. no_match : repli générique (le plus souvent occasion déclarée sur
  //    les pièces, ou conflit météo — non distingués plus finement ici
  //    pour ne pas inventer une cause non vérifiée).
  const hasAnyTop = pool.some((i) => i.cat === "haut");
  const hasAnyBottom = pool.some((i) => BOTTOMS.includes(i.cat));
  const hasAnyOnepiece = pool.some((i) => i.cat === "robe" || i.cat === "combinaison");
  const hasStructuralOption = (hasAnyTop && hasAnyBottom) || hasAnyOnepiece;
  let reason: OutfitFailureReason;
  if (!hasStructuralOption) {
    reason = "missing_required_category";
  } else {
    const probe = attemptCoreOutfit(pool, weather, occasion, workMode, dateContext, preferredHexes, gender, 0, capsuleSeason, leviers, colorimetrie, soireeHabillee, interieurFestif);
    reason = hasCoreOutfit(probe.ids, pool, leviers) ? "formality_gap" : "no_match";
  }
  return {
    ids: [],
    missingCats: ["haut", "bas"],
    // Aucune tenue n'est rendue : il n'y a rien dont on puisse dire que
    // l'occasion a été élargie pour l'obtenir. L'écran affiche déjà un état
    // vide avec sa raison structurée.
    occasionRelachee: false,
    requestedFormality,
    resolvedFormality: requestedFormality,
    formalityDowngraded: false,
    noCompleteOutfit: true,
    reason,
  };
}

/** « Remplacer » une pièce (remplacementPiece.ts), à la différence d'une suggestion ou d'une adaptation à la météo. */
export interface ReplisDeRemplacement {
  /** Une suggestion se remplace dans le dressing ET la capsule, le dressing d'abord. Sinon, la capsule seulement en repli. */
  capsuleAussi: boolean;
}

/** Les catégories où chercher à la place d'une pièce : un bas pour un bas, un accessoire, un bijou ou un sac l'un pour l'autre. */
const groupeDeRemplacement = (cat: CategoryKey): CategoryKey[] =>
  BAS_CATS.includes(cat) ? BOTTOMS : cat === "accessoire" ? ["accessoire", "bijou", "sac"] : [cat];

/**
 * Les CANDIDATES de remplacement d'une pièce de la tenue (ou d'ajout : `pieceId` qui n'est dans la tenue), toutes les règles du moteur
 * appliquées : saison, sport/cocooning, plancher de formalité de l'occasion, baskets en tenue habillée (R-B6), soleil (R-B15), shorts
 * (R-B20), chaussures ouvertes sous la pluie (R-B21) et d'été sous 15° (R-B22), bornes de température, puis harmonize (couleur, formalité,
 * coupe, style). Sorti de swapOutfitPiece le 12/10/2026 pour que l'adaptation d'un look planifié à la météo suive EXACTEMENT les mêmes règles.
 */
export function candidatsDeRemplacement(
  outfitItems: Item[],
  pool: Item[],
  pieceId: number,
  cat: CategoryKey,
  occasion: OccasionKey = "all",
  workMode: WorkMode = "Présentiel",
  dateContext: DateContext = "Verre",
  weather?: Weather,
  /** Soirée habillée (occasions.ts) : les règles de l'ancienne « Sortie festive » s'appliquent au remplacement comme au tirage. */
  soireeHabillee = false,
  /**
   * « REMPLACER » ACCEPTE CE QUE LE TIRAGE ACCEPTE (22/12/2026, signalé une seconde fois : « Aucune autre pièce ne convient » à la place
   * d'une chemise, par 9°). Trois souplesses du tirage manquaient ici, et vidaient la liste :
   *  · une pièce légère sous sa température minimale reste possible, une couche ou des collants la complétant (R-B18, R-B19) — ici, si
   *    la tenue les garde ou si la pièce remplacée était déjà dans ce cas ; et si rien d'autre ne convient, un haut ou une robe légers,
   *    « Pour l'extérieur » conseillant déjà la couche ;
   *  · par temps froid, une maille de rôle « base » vaut un haut (R-S37), et inversement ;
   *  · faute de pièce au plancher de formalité de l'occasion, les paliers de repli (FORMALITY_FALLBACK_CHAIN), un par un.
   * Les autres appels (alerte météo, suggestions, valise) gardent les bornes strictes : ils cherchent une pièce adaptée au temps qu'il fait.
   */
  replis?: ReplisDeRemplacement
): Item[] {
  const catGroup = groupeDeRemplacement(cat);
  // « Remplacer » par temps froid : une maille de rôle « base » peut être le haut principal (R-S37), donc remplacer le haut, et l'inverse
  // — seulement si la tenue ne garde ni autre haut ni autre maille.
  const garde = outfitItems.filter((i) => i.id !== pieceId);
  const hautOuMaille = Boolean(
    replis && weather && weather.temp <= SEUIL_MANTEAU && TOP_LAYER_CATS.includes(cat) && !garde.some((i) => TOP_LAYER_CATS.includes(i.cat) || i.cat === "robe" || i.cat === "combinaison")
  );
  const dansLeGroupe = (i: Item) => (hautOuMaille ? i.cat === "haut" || (i.cat === "pull" && rolePieceOf(i) === "base") : catGroup.includes(i.cat));
  // Signalé le 22/09/2026 : échanger un accessoire empilait « Gourde de sport »
  // trois fois dans la même tenue. `catGroup` regroupe accessoire/bijou/sac,
  // donc une tenue en porte plusieurs à la fois — et seule la pièce échangée
  // était écartée des candidates, jamais ses voisines. Le remplaçant pouvait
  // donc être une pièce DÉJÀ portée, et `outfit` est une liste d'identifiants
  // que l'écran rend telle quelle : deux fois le même identifiant, deux
  // lignes. Écarter tout ce que la tenue porte déjà est la seule garantie qui
  // tienne quelle que soit la catégorie.
  const dejaPortees = new Set(outfitItems.filter((i) => i.id !== pieceId).map((i) => i.id));
  let candidates = pool.filter((i) => dansLeGroupe(i) && i.id !== pieceId && !dejaPortees.has(i.id));
  // R-S22 — symétrique du tirage : en Cocooning, pas d'écharpe proposée en accessoire.
  if (occasion === "cocooning") candidates = candidates.filter((i) => i.accessoireType !== "Écharpe");
  // R-B26 — symétrique du tirage : sur une robe pull, aucune pièce de la catégorie pull (pull, gilet, cardigan).
  if (outfitItems.some((i) => i.id !== pieceId && estRobePull(i))) candidates = candidates.filter((i) => i.cat !== "pull");
  // Et une robe pull ne remplace pas une robe sous laquelle la tenue porte déjà un pull ou un gilet.
  if (outfitItems.some((i) => i.id !== pieceId && i.cat === "pull")) candidates = candidates.filter((i) => !estRobePull(i));
  // R-B27 — symétrique du tirage : jamais un blazer avec un sweat, dans les deux sens.
  candidates = candidates.filter((i) => blazerEtSweatCompatibles(i, outfitItems.filter((o) => o.id !== pieceId)));
  // R-S23 — symétrique du tirage : la tenue porte déjà une pièce sans manches, le remplaçant en a (exclu en automne-hiver, préféré sinon).
  if (outfitItems.some((i) => i.id !== pieceId && i.manches === "sans")) {
    const avecManches = candidates.filter((i) => i.manches !== "sans");
    if (weather?.season === "Automne / Hiver") candidates = avecManches;
    else if (avecManches.length) candidates = avecManches;
  }
  // La saison déclarée d'une pièce du dressing est une règle dure (08/10/2026) — symétrique du filtre de generateOutfit.
  if (weather) candidates = candidates.filter((i) => isCatalogId(i.id) || estDeSaison(i, weather));
  // Priorité au réel sur le groupe accessoire/bijou/sac — même correctif 22/08/2026 que dans generateOutfit (cf. son commentaire) : pas
  // seulement à la génération automatique, aussi lors d'un remplacement manuel.
  // CORRIGÉ LE 22/12/2026 (signalé : « pourquoi je ne peux pas remplacer la chemise alors qu'il y a d'autres hauts du même type dans ma
  // capsule ? ») : la capsule était écartée AVANT les règles ci-dessous. Un haut du dressing qui n'en passait aucune (trop décontracté,
  // hors température) vidait donc la liste, capsule comprise. Le réel garde la priorité s'il en RESTE après les règles ; sinon, la capsule.
  const reelles = candidates.filter((i) => !isCatalogId(i.id));
  const chercher = (legeres: PiecesLegeres, plancher?: number): Item[] => {
    const selonLesRegles = (liste: Item[]) =>
      reglesDeRemplacement(liste, outfitItems, pieceId, cat, occasion, workMode, dateContext, weather, soireeHabillee, legeres, plancher);
    if (!reelles.length) return selonLesRegles(candidates);
    const convenables = selonLesRegles(reelles);
    if (replis?.capsuleAussi) return [...convenables, ...selonLesRegles(candidates.filter((i) => isCatalogId(i.id)))];
    return convenables.length ? convenables : selonLesRegles(candidates);
  };
  if (!replis) return chercher("jamais");
  const completees = chercher("completees");
  if (completees.length) return completees;
  const aCompleter = chercher("aCompleter");
  if (aCompleter.length || occasion === "all") return aCompleter;
  const demande = effectiveFormality(occasion, workMode, dateContext, occasion === "soiree" && soireeHabillee);
  for (const palier of (FORMALITY_FALLBACK_CHAIN[demande] ?? []).slice(1)) {
    const repli = chercher("aCompleter", palier);
    if (repli.length) return repli;
  }
  return [];
}

/** Les pièces sous leur température minimale : jamais, si la tenue les complète déjà, ou même s'il reste une couche à ajouter. */
type PiecesLegeres = "jamais" | "completees" | "aCompleter";

/** La seconde moitié de candidatsDeRemplacement : les règles appliquées à une liste déjà choisie (dressing, ou capsule). */
function reglesDeRemplacement(
  liste: Item[],
  outfitItems: Item[],
  pieceId: number,
  cat: CategoryKey,
  occasion: OccasionKey,
  workMode: WorkMode,
  dateContext: DateContext,
  weather: Weather | undefined,
  soireeHabillee: boolean,
  legeres: PiecesLegeres,
  /** Le palier de formalité d'un repli ; absent : celui de l'occasion. */
  plancher?: number
): Item[] {
  let candidates = liste;
  const soireeHabilleeSwap = occasion === "soiree" && soireeHabillee;
  const catGroup = groupeDeRemplacement(cat);
  // Correctif 21/08/2026 (signalé : deux sacs dans la même tenue) — "sac" est
  // regroupé avec accessoire/bijou pour élargir les options d'échange, mais
  // jamais si un sac est déjà présent ailleurs dans la tenue.
  if (catGroup.includes("sac") && outfitItems.some((i) => i.cat === "sac" && i.id !== pieceId)) {
    candidates = candidates.filter((i) => i.cat !== "sac");
  }
  // R-B11/R-B12/R-B13/R-B14 — jamais relâchées, y compris sur un échange
  // manuel (fonction partagée avec generateOutfit, un seul endroit à tenir à jour).
  candidates = applySportCocooningFilter(candidates, occasion, workMode);
  // R-B18 — symétrique du filtre appliqué dans generateOutfit.
  if (occasion === "travail_formel" && workMode === "Télétravail") {
    candidates = candidates.filter((i) => i.cat !== "accessoire");
  }
  // R-B3 — symétrique du filtre appliqué dans generateOutfit, avec la même
  // compensation "haut sous veste structurée" (correctif 19/08/2026) : si
  // le reste de la tenue comporte déjà une veste assez formelle, le haut de
  // remplacement n'est pas soumis au plancher de formalité — jamais le bas.
  // Correctif 23/08/2026 : même exemption qu'à la génération automatique
  // (cf. son commentaire) pour une pièce dont l'occasion a été déclarée
  // explicitement — sinon un remplacement manuel pouvait exclure une pièce
  // que l'utilisatrice avait pourtant explicitement associée à cette occasion.
  if (occasion !== "all") {
    const minFormality = plancher ?? effectiveFormality(occasion, workMode, dateContext, soireeHabilleeSwap);
    const hasCompensatingVeste = outfitItems.some(
      (i) => i.id !== pieceId && i.cat === "veste" && formalityOf(i) >= minFormality
    );
    // UN PULL SUR UNE CHEMISE QUI TIENT LE PLANCHER (09/12/2026, R-S38 et R-S40) : à la génération, le pull posé sur la chemise
    // échappe au plancher — la chemise ancre la formalité, comme la veste ci-dessus ; sans cette symétrie, le conseil R-S40 ne trouvait
    // aucun pull au bureau et « changer ce pull » n'en proposait aucun.
    const chemiseAuPlancher = outfitItems.some((i) => i.id !== pieceId && i.cat === "haut" && isShirtLike(i) && formalityOf(i) >= minFormality);
    candidates = candidates.filter(
      (i) =>
        !CLOTHING_CATS.includes(i.cat) ||
        manteauHorsPlancher(i, minFormality >= 3) ||
        Boolean(i.occasion && i.occasion.includes(occasion)) ||
        (TOP_LAYER_CATS.includes(i.cat) && hasCompensatingVeste) ||
        (i.cat === "pull" && chemiseAuPlancher) ||
        formalityOf(i) >= minFormality
    );
    // Occasion explicitement déclarée sur la pièce (correctif 19/08/2026).
    // Relâchée plutôt que de ne proposer aucune alternative (correctif
    // 26/08/2026, symétrique du repli de poolFor à la génération) : la tenue
    // affichée peut désormais contenir une pièce retenue justement parce que
    // ce filtre avait vidé sa catégorie, "changer cette pièce" ne doit pas
    // se retrouver sans candidat pour cette même raison.
    const declaredOk = candidates.filter((i) => declaredOccasionOk(i, occasion));
    if (declaredOk.length) candidates = declaredOk;
  }
  // R-B6 — symétrique du filtre appliqué dans generateOutfit, jamais relâchée.
  if (isDressy(occasion, workMode, dateContext)) {
    candidates = candidates.filter((i) => i.cat !== "chaussures" || i.shoeType !== "Baskets");
  }
  // R-B15 — symétrique du filtre appliqué dans generateOutfit.
  if (weather && !isSunny(weather)) {
    candidates = candidates.filter((i) => !necessiteLeSoleil(i));
  }
  // R-B20 — symétrique du filtre appliqué dans generateOutfit, jamais relâchée.
  if (weather && weather.temp <= 22) {
    candidates = candidates.filter((i) => i.cat !== "short");
  }
  // R-B21 — symétrique du filtre appliqué dans generateOutfit, jamais relâchée.
  if (weather && isRainy(weather)) {
    candidates = candidates.filter((i) => i.cat !== "chaussures" || !i.shoeType || !CHAUSSURES_OUVERTES.includes(i.shoeType));
  }
  // R-B24 — symétrique du tirage : sur une robe ou une combinaison restée dans la tenue, jamais une veste ni un manteau de sport.
  if (OUTERWEAR_CATS.includes(cat) && outfitItems.some((i) => i.id !== pieceId && (i.cat === "robe" || i.cat === "combinaison"))) {
    candidates = candidates.filter((i) => !vetementDeSport(i));
  }
  // R-B22 — symétrique du filtre appliqué dans generateOutfit, jamais relâchée.
  if (weather && weather.temp < SEUIL_CHAUSSURES_D_ETE) {
    candidates = candidates.filter((i) => !estChaussureDEte(i));
  }
  // R-S29 (20/11/2026) — symétrique du tirage : une tenue qui garde un haut, une maille ou un bas de sport ne reçoit que des baskets ; et
  // une pièce de sport proposée à la place d'un haut ou d'un bas ne l'est que si les chaussures de la tenue sont des baskets.
  const sansPiece = outfitItems.filter((i) => i.id !== pieceId);
  const estBasket = chaussureAvecSport;
  const pieceDeSport = (i: Item) => (TOP_LAYER_CATS.includes(i.cat) || BOTTOMS.includes(i.cat)) && vetementDeSport(i);
  if (cat === "chaussures" && sansPiece.some(pieceDeSport)) {
    candidates = candidates.filter((i) => i.cat !== "chaussures" || estBasket(i));
  }
  // R-S30 (20/11/2026) — symétrique : la tenue garde une pièce de sport stricte, un vêtement proposé à sa place est de sport ; elle garde
  // des vêtements de ville, aucune pièce de sport stricte n'est proposée.
  if (sansPiece.some((i) => estVetement(i) && tenueDeSport(i))) candidates = candidates.filter((i) => !estVetement(i) || vaAvecLeSport(i));
  else if (sansPiece.some((i) => estVetement(i) && !vaAvecLeSport(i))) candidates = candidates.filter((i) => !estVetement(i) || !tenueDeSport(i));
  const chaussuresGardees = sansPiece.filter((i) => i.cat === "chaussures");
  if (chaussuresGardees.length && !chaussuresGardees.some(estBasket)) {
    candidates = candidates.filter((i) => !pieceDeSport(i));
  }
  // R-S32 (01/12/2026) — symétrique du tirage : des cuissardes ne sont proposées que si la tenue garde un bas court ; et une tenue qui
  // garde des cuissardes ne reçoit, à la place de son bas, de sa jupe ou de sa robe, qu'une pièce courte.
  if (cat === "chaussures" && !cuissardesPossibles(sansPiece)) candidates = candidates.filter((i) => !estCuissarde(i));
  if (sansPiece.some(estCuissarde)) candidates = candidates.filter((i) => !couvreLesJambes(i) || basCourt(i));
  // R-S42 — symétrique du tirage : pas de bottes hautes avec un pantalon gardé ; une tenue qui garde des bottes hautes ne reçoit pas de
  // pantalon, de jean ni de combinaison pantalon à la place de son bas.
  {
    if (cat === "chaussures" && portePantalon(sansPiece)) candidates = candidates.filter((i) => !estBotteHaute(i));
    if (sansPiece.some(estBotteHaute)) candidates = candidates.filter((i) => !portePantalon([i]));
  }
  // R-B23 — symétrique du filtre appliqué dans generateOutfit, jamais relâchée.
  if (OCCASIONS_SANS_SAC_A_DOS.includes(occasion)) {
    candidates = candidates.filter((i) => !estSacADos(i));
  }
  // R-B16 — symétrique de la préférence pluie appliquée dans generateOutfit,
  // molle jamais exclusive : ne filtre que s'il reste au moins une option.
  if (weather && isRainy(weather) && OUTERWEAR_CATS.includes(cat)) {
    const rainResistant = candidates.filter((i) => i.resistePluie);
    if (rainResistant.length) candidates = rainResistant;
  }
  // R-S20 — symétrique du tirage : par forte chaleur, pas de chaussures fermées et chaudes s'il reste une autre paire. Molle.
  if (cat === "chaussures") candidates = chaussuresPourLaChaleur(candidates, weather);
  // R-S16 — symétrique de la préférence de style par occasion appliquée
  // dans generateOutfit (cf. OCCASION_STYLE_PREFS), molle jamais exclusive.
  if (cat === "chaussures") {
    const shoeTypePrefs = (soireeHabilleeSwap ? PREFS_SOIREE_HABILLEE : occasion === "travail_formel" && workMode === "Entretien" ? PREFS_ENTRETIEN : OCCASION_STYLE_PREFS[occasion])?.shoeTypes;
    if (shoeTypePrefs?.length) {
      const styled = candidates.filter((i) => i.shoeType && shoeTypePrefs.includes(i.shoeType));
      if (styled.length) candidates = styled;
    }
  }
  // R-S19 — symétrique du tirage : en Voyage, les pièces décontractées d'abord, les baskets d'abord pour les chaussures. Molle.
  if (occasion === "voyage") {
    // R-S33 : une robe de voyage, aussi (épaules et bras couverts par temps frais).
    const souples = candidates.filter((i) =>
      cat === "chaussures" ? i.shoeType === "Baskets" || formalityOf(i) === 0 : formalityOf(i) <= 1 && !estDenim(i) && (!weather || robeDeVoyage(i, weather.temp))
    );
    if (souples.length) candidates = souples;
    if (weather) {
      const matiere = candidates.filter((i) => matiereDeVoyage(i, weather.season));
      if (matiere.length) candidates = matiere;
    }
  }
  // R-S28 — symétrique du tirage : en Rendez-vous · Activité, les pièces décontractées d'abord. Molle.
  if (occasion === "date" && DATES_DECONTRACTEES.includes(dateContext)) {
    const decontractees = candidates.filter((i) => formalityOf(i) <= 1);
    if (decontractees.length) candidates = decontractees;
  }
  // R-S17 — symétrique du filtre appliqué dans generateOutfit : pas de
  // chemise/chemisier (haut) ni de robe chemise en soirée habillée, molle
  // jamais exclusive.
  if (soireeHabilleeSwap && (cat === "haut" || cat === "robe" || cat === "combinaison")) {
    const nonChemise = candidates.filter((i) => !["Chemise", "Chemisier"].includes(i.subtype ?? ""));
    if (nonChemise.length) candidates = nonChemise;
  }
  // Plage de température — symétrique du filtre appliqué dans generateOutfit.
  if (weather) {
    const tropFroidPour = (i: Item) => i.meteoMinTemp != null && weather.temp < i.meteoMinTemp;
    const garde = outfitItems.filter((i) => i.id !== pieceId);
    const dejaLegere = outfitItems.some((i) => i.id === pieceId && tropFroidPour(i));
    const coucheGardee = garde.some((i) => i.cat === "pull" || OUTERWEAR_CATS.includes(i.cat));
    const collantsGardes = garde.some((i) => i.accessoireType === "Collants");
    const admise = (i: Item): boolean => {
      if (legeres === "jamais" || !TEMP_COMPENSATED_CATS.includes(i.cat)) return false;
      if (COMPLETEES_PAR_UNE_COUCHE.includes(i.cat)) return legeres === "aCompleter" || dejaLegere || coucheGardee;
      return collantsGardes;
    };
    candidates = candidates.filter((i) => {
      if (tropFroidPour(i) && !admise(i)) return false;
      if (i.meteoMaxTemp != null && weather.temp > i.meteoMaxTemp) return false;
      if (exterieurTropChaud(i, weather.temp)) return false;
      return true;
    });
  }
  // R-B19 — symétrique du filtre appliqué dans generateOutfit : les collants
  // ne remplacent jamais un accessoire si le reste de la tenue ne comporte
  // ni robe, ni jupe, ni short. La température reste gérée séparément par
  // le filtre générique meteo_min_temp/meteo_max_temp ci-dessus.
  if (cat === "accessoire") {
    const hasRobeJupeOuShort = outfitItems.some(
      (i) => i.id !== pieceId && (i.cat === "robe" || i.cat === "jupe" || i.cat === "short")
    );
    if (!hasRobeJupeOuShort) {
      candidates = candidates.filter((i) => i.cat !== "accessoire" || i.accessoireType !== "Collants");
    }
  }
  if (!candidates.length) return [];
  const rest = outfitItems.filter((i) => i.id !== pieceId);
  return harmonize(candidates, rest);
}

/**
 * Remplace une pièce de la tenue par une autre de la même famille de
 * catégorie, en priorité une qui s'accorde avec le reste de la tenue.
 * Les baskets sont écartées du tirage si l'occasion est habillée (R-B6).
 */
export function swapOutfitPiece(
  outfitItems: Item[],
  pool: Item[],
  pieceId: number,
  cat: CategoryKey,
  occasion: OccasionKey = "all",
  workMode: WorkMode = "Présentiel",
  dateContext: DateContext = "Verre",
  weather?: Weather,
  /** Soirée habillée (occasions.ts) : les règles de l'ancienne « Sortie festive » s'appliquent au remplacement comme au tirage. */
  soireeHabillee = false
): number[] {
  const next = rand(candidatsDeRemplacement(outfitItems, pool, pieceId, cat, occasion, workMode, dateContext, weather, soireeHabillee));
  if (!next) return outfitItems.map((i) => i.id);
  return outfitItems.map((i) => (i.id === pieceId ? next.id : i.id));
}

/** Une règle bloquante déclenchée, avec son message en langage simple (jamais le nom technique côté UI). */
export interface BlockingHit {
  id: string;
  message: string;
  /** R-B9 uniquement : bloque réellement la sauvegarde (contrairement aux autres règles, juste signalées). */
  hard?: boolean;
}

/**
 * Évalue les 10 règles bloquantes (R-B1 à R-B10) sur un ensemble de pièces.
 * Sauf R-B9, aucune n'empêche la sauvegarde : sert uniquement à afficher un
 * bandeau doux, non alarmant, quand une règle est contournée manuellement
 * (Création de looks). La génération automatique, elle, évite ces
 * combinaisons en amont via generateOutfit/harmonize.
 */
export function evaluateBlocking(
  pieces: Item[],
  occasion: OccasionKey,
  weather: Weather,
  workMode: WorkMode = "Présentiel",
  dateContext: DateContext = "Verre"
): BlockingHit[] {
  const hits: BlockingHit[] = [];
  const clothing = pieces.filter((i) => CLOTHING_CATS.includes(i.cat));

  if (pieces.some((i) => !estDeSaison(i, weather))) {
    hits.push({ id: "R-B1", message: "Une pièce n'est pas vraiment de saison aujourd'hui." });
  }

  // R-B2 et R-B3 ne jugent pas le manteau (19/10/2026, manteauHorsPlancher) : porté par-dessus et enlevé, il ne fixe pas le niveau
  // d'habillement de la tenue ; un manteau en laine sur une robe de cérémonie n'est pas un « contraste ».
  const habillement = clothing.filter((i) => i.cat !== "manteau");
  if (habillement.length >= 2) {
    const formalities = habillement.map(formalityOf);
    if (Math.max(...formalities) - Math.min(...formalities) > 2) {
      hits.push({ id: "R-B2", message: "Le niveau habillé de cette tenue est assez contrasté d'une pièce à l'autre." });
    }
  }

  if (occasion !== "all" && habillement.length) {
    const minFormalityRequired = effectiveFormality(occasion, workMode, dateContext);
    // Correctif 19/08/2026 : une veste structurée compense la formalité du
    // haut (ex. "t-shirt + blazer" pour le bureau), cf. generateOutfit —
    // exclut le haut du calcul quand une telle veste est présente, jamais
    // le bas.
    const hasCompensatingVeste = pieces.some((i) => i.cat === "veste" && formalityOf(i) >= minFormalityRequired);
    const relevant = hasCompensatingVeste ? habillement.filter((i) => !TOP_LAYER_CATS.includes(i.cat)) : habillement;
    const minFormality = relevant.length ? Math.min(...relevant.map(formalityOf)) : minFormalityRequired;
    if (minFormality < minFormalityRequired) {
      hits.push({ id: "R-B3", message: "Cette tenue est peut-être un peu trop décontractée pour l'occasion choisie." });
    }
  }

  const hasRobeOrCombi = pieces.some((i) => i.cat === "robe" || i.cat === "combinaison");
  const topBottom = clothing.filter((i) => TOP_OR_BOTTOM_CATS.includes(i.cat));
  if (!hasRobeOrCombi && topBottom.length === 2) {
    const [a, b] = topBottom;
    const ca = coupeOf(a);
    const cb = coupeOf(b);
    if (ca === cb && ca !== "regular") {
      hits.push({
        id: "R-B4",
        message:
          ca === "oversize"
            ? "Haut et bas très amples ensemble, essaie d'équilibrer avec une pièce plus près du corps."
            : "Haut et bas très ajustés ensemble, essaie d'apporter un peu de volume.",
      });
    }
  }

  // R-B5 assoupli (nuance demandée le 19/08/2026, cf. generateOutfit) : un
  // bas, ou un haut "base", n'a pas de sens à côté d'une robe/combinaison —
  // mais un haut "calque" (chemise ouverte, gilet léger) en contexte
  // décontracté est un vrai geste stylistique, jamais signalé.
  if (hasRobeOrCombi) {
    const dressy = isDressy(occasion, workMode, dateContext);
    const piecesUniques = pieces.filter((i) => i.cat === "robe" || i.cat === "combinaison");
    const offending = pieces.some((i) => {
      if (!TOP_OR_BOTTOM_CATS.includes(i.cat)) return false;
      if (piecesUniques.every((u) => chemiseAmpleSurCombinaison(i, u))) return false;
      if (!TOP_LAYER_CATS.includes(i.cat)) return true; // un bas n'a jamais de sens ici
      return dressy || rolePieceOf(i) !== "calque";
    });
    if (offending) {
      hits.push({ id: "R-B5", message: "Une robe ou une combinaison se suffit à elle-même, sans haut ni bas en plus." });
    }
  }

  const dressy = isDressy(occasion, workMode, dateContext);
  if (dressy && pieces.some((i) => i.cat === "chaussures" && i.shoeType === "Baskets")) {
    hits.push({ id: "R-B6", message: "Les baskets sont peut-être trop décontractées pour cette occasion." });
  }

  if (clothing.some(recentlyWorn)) {
    hits.push({ id: "R-B7", message: "Une pièce de cette tenue a déjà été portée il y a moins de 2 jours." });
  }

  const tops = pieces.filter((i) => TOP_LAYER_CATS.includes(i.cat));
  if (tops.length) {
    const roles = tops.map(rolePieceOf);
    const calqueCount = roles.filter((r) => r === "calque").length;
    if (calqueCount >= 2) {
      hits.push({ id: "R-B8", message: "Deux pièces amples superposées en même temps, essaie d'en retirer une." });
    } else if (calqueCount === 1 && dressy) {
      hits.push({ id: "R-B8", message: "Une pièce ample en superposition dans un contexte habillé, à valider toi-même." });
    }
  }

  // R-B9 — une veste ou un manteau seul ne fait pas une tenue complète.
  // Seule règle qui bloque réellement la sauvegarde (cf. section 6 du brief).
  if (violatesOuterwearRule(pieces)) {
    hits.push({
      id: "R-B9",
      message: "Ajoute un haut, une robe ou une combinaison sous ta veste pour compléter la tenue.",
      hard: true,
    });
  }

  // R-B10 — deux chemises/chemisiers en même temps, quel que soit leur rôle.
  const shirtLike = pieces.filter((i) => i.subtype === "Chemise" || i.subtype === "Chemisier");
  if (shirtLike.length >= 2) {
    hits.push({ id: "R-B10", message: "Deux chemises dans la même tenue, essaie d'en retirer une." });
  }

  return hits;
}

/** Résultat du scoring d'une tenue complète (R-S1 à R-S11, plus suggestions proactives R-S12 à R-S14). */
export interface LookScore {
  score: number;
  badge: "recommande" | "neutre" | "ajuster";
  /** Message ciblé sur la règle de scoring la plus pénalisante, seulement si badge === "ajuster". */
  adjustMessage: string;
  /** Suggestions proactives dismissibles (R-S12/R-S13/R-S14) — indépendantes, plusieurs peuvent s'afficher à la fois. */
  /** Ce que chaque règle a ajouté (+) ou retiré (−) au score de base 100 : la note de l'avis de styliste en lit les familles. */
  regles: { regle: string; points: number; message?: string }[];
  proactives: {
    key: string;
    text: string;
    /** Pièce concrète à suggérer (R-S13/R-S14 uniquement, recette 23/08/2026) — une pièce du dressing en priorité depuis le 27/09/2026, sinon du catalogue ; absente si le pool n'en a aucune ; jamais pour R-S12 (layering). */
    suggestedId?: number;
  }[];
}

/**
 * Calcule le score d'une tenue complète (R-S1 à R-S11). Non bloquant :
 * une tenue reste toujours proposable quel que soit son score. Seuils :
 * ≥80 recommandé, 50-79 neutre, <50 bandeau d'ajustement ciblé sur la
 * règle la plus pénalisante (jamais cumulé, jamais le nom technique).
 */
export function computeLookScore(
  pieces: Item[],
  occasion: OccasionKey,
  paletteHexList: string[],
  morphology: string | null,
  dismissed: Set<string>,
  weather: Weather,
  workMode: WorkMode = "Présentiel",
  dateContext: DateContext = "Verre",
  /**
   * Pool actif (recette 23/08/2026, extension du mécanisme d'achat aux
   * suggestions R-S13/R-S14) — sert uniquement à identifier une pièce
   * concrète du catalogue à suggérer (avec lien_affiliation) pour ces deux
   * cartes ; jamais consulté ailleurs dans cette fonction. Facultatif : les
   * autres appelants (CreateLookScreen, getOutfitsForItem) n'ont pas besoin
   * de cette suggestion et continuent de fonctionner sans y toucher.
   */
  pool: Item[] = [],
  /** Colorimétrie du profil — R-S18 (bonus seul). Non renseignée, score d'origine. */
  colorimetrie?: ColorimetrieMoteur | null,
  /** Levier de mesure (LeviersMesure.sansAccordsWada) : sans lui, R-S19 compte. */
  leviers?: Pick<LeviersMesure, "sansAccordsWada" | "silhouetteRonde" | "coupesPreferees">,
  /** La silhouette déclarée (fine / moyenne / ronde, silhouetteRonde.ts) — la question n'est pas encore posée : personne ne la passe. */
  corpulence?: Corpulence | null,
  /** Les coupes préférées du profil (16/11/2026, R-S31) : null ou absentes, aucun effet. */
  coupesPreferees?: readonly CoupePreferee[] | null
): LookScore {
  const clothing = pieces.filter((i) => CLOTHING_CATS.includes(i.cat));
  const accessories = pieces.filter((i) => ACCESSORY_CATS.includes(i.cat));
  const penalties: [number, string][] = [];
  const bonuses: number[] = [];
  // Contribution de CHAQUE règle (03/10/2026, note de l'avis de styliste) : même arithmétique, simplement tracée.
  const trace: LookScore["regles"] = [];
  const bon = (regle: string, points: number) => { bonuses.push(points); trace.push({ regle, points }); };
  const pen = (regle: string, points: number, message: string) => { penalties.push([points, message]); trace.push({ regle, points: -points, message }); };

  // R-S1 — sobriété chromatique
  const nonNeutralClothingHex = new Set(clothing.filter((i) => !isNeutralColor(i.color)).map((i) => i.hex));
  if (nonNeutralClothingHex.size > 3) {
    pen("R-S1", 10, "Cette tenue a beaucoup de couleurs, essaie d'en retirer une.");
  }

  // R-S2 — harmonie cercle chromatique (bijou exclu, simple accent métallique)
  const nonNeutralAll = pieces.filter((i) => i.cat !== "bijou" && !isNeutralColor(i.color));
  let harmonious = false;
  for (let i = 0; i < nonNeutralAll.length && !harmonious; i++) {
    for (let j = i + 1; j < nonNeutralAll.length; j++) {
      if (nonNeutralAll[i].hex !== nonNeutralAll[j].hex && huesHarmonious(nonNeutralAll[i].hex, nonNeutralAll[j].hex)) {
        harmonious = true;
        break;
      }
    }
  }
  if (harmonious) bon("R-S2", 15);

  // R-S19 — UN ACCORD À LA WADA (12/11/2026, accordsCouleurs.ts) : plusieurs couleurs non neutres qui s'accordent par leurs tons
  // rompus, une seule franche au plus et l'écart de clarté — même quand le cercle chromatique (R-S2) n'y voit rien. Bijou exclu.
  // ARBITRAGE ÉDITORIAL : +10, moins que R-S2 (+15), pour récompenser l'accord sans faire passer toutes les tenues à la couleur.
  if (!leviers?.sansAccordsWada && accordAPlusieursCouleurs(pieces.filter((i) => i.cat !== "bijou"))) bon("R-S19", 10);

  // R-S3 — règle 60/30/10 (approximation sur poids par catégorie, pas de vraie surface)
  const WEIGHT: Partial<Record<CategoryKey, number>> = {
    haut: 3, pantalon: 3, jean: 3, short: 3, robe: 3, combinaison: 3, jupe: 3, pull: 3, veste: 3, manteau: 3,
    chaussures: 1, sac: 1, bijou: 1, accessoire: 1,
  };
  const colorWeights = new Map<string, number>();
  pieces.forEach((i) => colorWeights.set(i.hex, (colorWeights.get(i.hex) || 0) + (WEIGHT[i.cat] || 1)));
  const totalW = [...colorWeights.values()].reduce((a, b) => a + b, 0);
  const sortedW = [...colorWeights.values()].sort((a, b) => b - a);
  const topShare = totalW ? sortedW[0] / totalW : 0;
  const secondShare = totalW && sortedW[1] ? sortedW[1] / totalW : 0;
  if (topShare >= 0.5 && secondShare <= 0.35) bon("R-S3", 10);

  // R-S4 — mélange de métaux
  const metals = new Set(pieces.map(metalOf).filter((m) => m !== "aucun"));
  if (metals.size > 1) pen("R-S4", 5, "Tes bijoux mélangent or et argent.");

  // R-S5 — une seule pièce statement
  const statementCount = pieces.filter(isStatement).length;
  if (statementCount >= 2) {
    pen("R-S5", 15, "Deux pièces qui attirent l'œil en même temps, essaie d'en adoucir une.");
  }

  // R-S6 — cohérence chaussures/tenue
  const shoe = pieces.find((i) => i.cat === "chaussures");
  if (shoe && (isNeutralColor(shoe.color) || clothing.some((i) => i.hex === shoe.hex))) {
    bon("R-S6", 10);
  }

  // R-S7 — compétition sac/chaussures
  const bag = pieces.find((i) => i.cat === "sac");
  if (bag && shoe && isStatement(bag) && isStatement(shoe)) {
    pen("R-S7", 10, "Ton sac et tes chaussures sont tous les deux très affirmés.");
  }

  // R-S8 — variété de matières (bijou exclu, pas de "matière" tissu pertinente)
  const matieres = new Set(pieces.filter((i) => i.cat !== "bijou").map(matiereOf));
  if (matieres.size > 1) bon("R-S8", 5);

  // R-S9 — RETIRÉE le 29/08/2026. Elle reposait sur morphoFit / morphoVigilance,
  // c'est-à-dire sur les mêmes expressions régulières que la sélection de
  // capsule vient d'abandonner : aucune des 623 pièces du catalogue n'a la
  // colonne `morphologies` renseignée, donc le signal n'a jamais reposé sur
  // une donnée déclarée. Le garder ici aurait laissé le score récompenser un
  // signal que la sélection ne croit plus, et sa branche négative affichait la
  // seule phrase morphologique de l'application — une phrase qui porte un
  // jugement sur la silhouette de l'utilisatrice à partir d'une regex sur un
  // nom de produit.
  //
  // Le score ne comporte donc plus aucun terme morphologique. Le modèle V2
  // (garmentEffect) reste hors production et hors du score : il décrit l'effet
  // des vêtements, jamais le corps, et son branchement éventuel se fera dans
  // la sélection, pas ici.

  // R-S20 — LA SILHOUETTE RONDE (15/11/2026, silhouetteRonde.ts). Un BONUS seul, sans phrase : les pièces dont la famille sert la
  // combinaison morphologie + silhouette ronde. Ce n'est pas le retour de R-S9 (retirée le 29/08/2026) : aucun malus, aucun message,
  // et la détection lit le vêtement (encolure, coupe, matière), jamais un jugement sur le corps. Seuils de score inchangés.
  if (leviers?.silhouetteRonde ?? BONUS_SILHOUETTE_RONDE_EN_PRODUCTION) {
    const b = bonusSilhouetteRonde(pieces, morphology, corpulence);
    if (b) bon("R-S20", b);
  }
  // R-S31 — LES COUPES PRÉFÉRÉES (16/11/2026, coupesPieces.ts). Un BONUS seul, sans phrase ni malus : les vêtements d'une coupe que la
  // personne a dit préférer. Une coupe inconnue ne compte pas. Seuils de score inchangés.
  if (leviers?.coupesPreferees ?? BONUS_COUPES_PREFEREES_EN_PRODUCTION) {
    const b = bonusCoupesPreferees(clothing, coupesPreferees);
    if (b) bon("R-S31", b);
  }

  // R-S10 — palette personnelle du profil (préférence molle, jamais exclusive)
  if (paletteHexList.length && pieces.some((i) => paletteHexList.includes(i.hex))) bon("R-S10", 10);

  // R-S18 (30/09/2026) — couleurs de sa saison près du visage, aucune « avec
  // modération » : un bonus, jamais une pénalité, donc jamais de bandeau.
  if (accordVisage(pieces, colorimetrie ?? null)) bon("R-S18", 10);

  // R-S11 — layering réussi (base + calque en contexte décontracté)
  // UNE CHEMISE SOUS UN PULL (09/12/2026, arbitré par la propriétaire : « ajoute le bonus de note ») compte aussi comme une
  // superposition réussie, même si les deux pièces sont de rôle « base », et dans tout contexte : c'est le geste de R-S38, au bureau
  // compris. Un pull fermé (fermetureMaille), ni sweat ni col roulé — pas une maille ouverte, déjà comptée comme calque.
  const tops = pieces.filter((i) => TOP_LAYER_CATS.includes(i.cat));
  const roles = tops.map(rolePieceOf);
  const dressy = isDressy(occasion, workMode, dateContext);
  const hasBase = roles.includes("base");
  const hasCalque = roles.includes("calque");
  const chemiseSousPull =
    tops.some((i) => i.cat === "haut" && isShirtLike(i)) &&
    tops.some((i) => i.cat === "pull" && fermetureMaille(i) === "fermée" && !estSweat(i) && !isColRoule(i));
  if ((hasBase && hasCalque && !dressy) || chemiseSousPull) bon("R-S11", 10);

  // R-S15 — anti-répétition graduée (reclassifiée depuis l'ex-R-B7 bloquant,
  // cf. moteur de règles section 20) : jamais un filtre dur qui exclurait
  // une pièce du pool, seulement une pénalité de score sur la tenue
  // complète — une combinaison récemment portée reste toujours proposable,
  // simplement moins favorisée. Uniquement les catégories vêtement
  // (CLOTHING_CATS) — jamais chaussures/sacs/bijoux/accessoires, qui se
  // réutilisent librement d'un look à l'autre.
  const mostRecentWorn = clothing.reduce<number | null>(
    (min, i) => (i.worn == null ? min : min == null ? i.worn : Math.min(min, i.worn)),
    null
  );
  if (mostRecentWorn != null) {
    if (mostRecentWorn <= 1) pen("R-S15", 30, "Cette tenue ressemble beaucoup à celle d'hier, essaie de varier une pièce.");
    else if (mostRecentWorn <= 3) pen("R-S15", 15, "Cette tenue a été portée il y a peu, une petite variation la rafraîchirait.");
    else if (mostRecentWorn <= 14) pen("R-S15", 5, "Cette tenue a déjà été portée récemment.");
  }

  let score = 100;
  penalties.forEach(([w]) => { score -= w; });
  bonuses.forEach((w) => { score += w; });
  score = Math.max(0, Math.min(120, score));

  penalties.sort((a, b) => b[0] - a[0]);
  const badge: LookScore["badge"] = score >= 80 ? "recommande" : score < 50 ? "ajuster" : "neutre";
  const adjustMessage = badge === "ajuster" && penalties.length ? penalties[0][1] : "";

  // R-S12/R-S13/R-S14 — suggestions proactives, indépendantes les unes des
  // autres (plusieurs peuvent s'afficher en même temps, chacune dismissible séparément).
  const proactives: LookScore["proactives"] = [];

  // R-S12 — layering : un seul haut, effectivement un calque ouvert (chemise
  // oversize, gilet léger...), contexte décontracté.
  // Correctif 22/08/2026 (signalé : cartouche affiché avec une combinaison +
  // une chemise oversize) — "il te manque un débardeur ou un t-shirt" n'a de
  // sens que si ce haut EST la base de la tenue (structure haut+bas) : avec
  // une robe/combinaison déjà présente, ce même haut oversize est un calque
  // porté par-dessus une pièce qui couvre déjà tout le corps, jamais un haut
  // ouvert cherchant une base dessous.
  // Correctif 23/08/2026 (signalé : "T-shirt ample" — un haut fermé, jamais
  // porté ouvert par-dessus quoi que ce soit — déclenchait la suggestion
  // aussi souvent qu'une vraie chemise oversize ouverte) — l'ancien
  // /oversize|ample|chemise/i confondait la coupe du vêtement avec son rôle
  // réel. rolePieceOf (attributes.ts, déjà la source de vérité de R-S11 pour
  // la même distinction) exclut justement les t-shirts/débardeurs/polos de
  // "calque" quelle que soit leur coupe (NEVER_LAYER_RE) — seul un vrai
  // calque ouvert (chemise oversize, gilet léger...) a un intérêt réel à
  // porter quelque chose dessous.
  const hasOnepiece = pieces.some((i) => i.cat === "robe" || i.cat === "combinaison");
  if (
    tops.length === 1 &&
    !hasOnepiece &&
    dressy === false &&
    rolePieceOf(tops[0]) === "calque" &&
    !dismissed.has("layer")
  ) {
    proactives.push({
      key: "layer",
      text: "Un débardeur ou un t-shirt dessous compléterait cette tenue.",
    });
  }

  // Pièce concrète à suggérer pour R-S13/R-S14 (recette 23/08/2026) —
  // uniquement une pièce du catalogue avec lien_affiliation renseigné : sans
  // ce lien, la carte reste le texte seul d'aujourd'hui, comportement
  // inchangé (extension du mécanisme d'achat déjà utilisé sur l'écran
  // Capsule, jamais une nouvelle logique parallèle). Jamais une pièce déjà
  // présente dans la tenue affichée. Le lien_affiliation n'est plus une
  // condition d'affichage de la pièce elle-même (correctif 23/08/2026,
  // signalé : la card doit toujours montrer un visuel de la capsule avec
  // "Ajouter à la tenue") — seul le bouton "Acheter cette pièce" reste
  // conditionné à sa présence, côté rendu (TenuesScreen).
  const pieceIds = new Set(pieces.map((i) => i.id));
  // Jamais une pièce dont le "rôle" (accessoireType/bijouType/sacType) est
  // déjà tenu par une pièce de la tenue affichée (correctif 23/08/2026,
  // signalé : une deuxième paire de lunettes de soleil suggérée alors que la
  // tenue en porte déjà une) — sans intérêt réel, même si l'id diffère.
  // Limité aux pièces au sous-type connu des deux côtés : sans sous-type
  // déclaré, on ne sait pas si les rôles se recoupent, donc on ne bloque pas
  // par excès de prudence plutôt que de risquer d'exclure une suggestion
  // valable (ex. une ceinture déjà présente ne doit pas empêcher de
  // suggérer des lunettes, même toutes deux catégorie "accessoire").
  const hasSameSlot = (candidate: Item): boolean =>
    pieces.some((p) => {
      if (p.cat !== candidate.cat) return false;
      if (candidate.accessoireType) return p.accessoireType === candidate.accessoireType;
      if (candidate.bijouType) return p.bijouType === candidate.bijouType;
      if (candidate.sacType) return p.sacType === candidate.sacType;
      return false;
    });
  // UNE PIÈCE DU DRESSING D'ABORD (27/09/2026, parcours « Compléter la
  // tenue »). La sélection était réservée aux pièces du catalogue : une
  // utilisatrice qui possède une veste recevait « complète avec une veste »
  // sans que la sienne lui soit proposée — wardrobePool ne contient alors
  // aucune veste du catalogue, sa catégorie étant pourvue par le dressing.
  // Les pièces possédées passent désormais en tête, le catalogue ensuite.
  // Seule la PIÈCE proposée change : déclencheurs, textes et score intacts.
  const dressingDAbord = (a: Item, b: Item) => Number(isCatalogId(a.id)) - Number(isCatalogId(b.id));
  // LES RÈGLES DU MOTEUR (12/10/2026, audit : « tenir compte des règles du moteur quand l'application recommande »). La pièce suggérée est
  // prise parmi les candidates que le moteur accepterait pour cette tenue (candidatsDeRemplacement : météo, soleil — des lunettes de soleil
  // n'étaient pas écartées par temps nuageux —, pluie, saison, occasion, formalité, couleur, coupe, style), plus seulement parmi les pièces de
  // la catégorie. Le dressing reste devant le catalogue.
  const candidatesDuMoteur = (cats: CategoryKey[]): Item[] =>
    cats.flatMap((cat) => candidatsDeRemplacement(pieces, pool, -1, cat, occasion, workMode, dateContext, weather)).filter((i) => cats.includes(i.cat));
  const findSuggestedPiece = (cats: CategoryKey[], extra: (i: Item) => boolean): number | undefined =>
    candidatesDuMoteur(cats)
      .filter((i) => !pieceIds.has(i.id) && !hasSameSlot(i) && extra(i))
      .sort(dressingDAbord)[0]?.id;

  // Un bijou doré/argenté/cuivré (palette PALETTE_BIJOU, data.ts) n'est pas
  // une "touche de couleur" — c'est une finition métallique, pas plus
  // chromatique qu'un neutre (correctif 23/08/2026, signalé : une bague
  // argentée suggérée pour R-S13). isNeutralColor (attributes.ts) ne
  // couvre que les neutres vêtement (blanc/noir/gris/camel...), jamais ces
  // teintes bijou — exclues séparément ici, dans le déclencheur ET la
  // sélection, pour rester cohérent des deux côtés. Une couleur absente
  // (jamais renseignée) n'est pas non plus une touche de couleur réelle —
  // sans ce garde-fou, isNeutralColor("") passe à tort (absente de la liste
  // des neutres nommés), laissant filtrer une pièce dont la couleur réelle
  // est simplement inconnue.
  // Correspondance par sous-chaîne plutôt qu'égalité stricte (correctif
  // 26/08/2026) : "Doré vieilli" et "Argent vieilli" existent en base et
  // échappaient à la liste exacte, donc une manchette dorée patinée était
  // encore proposée comme touche de couleur — exactement le cas que le
  // correctif du 23/08 visait. Même logique que isNeutralColor depuis le
  // 24/08, pour que les deux garde-fous se comportent pareil.
  const isColorAccent = (color: string): boolean => Boolean(color) && !isNeutralColor(color) && !isMetallicFinish(color);

  // R-S40 — UN PULL PAR-DESSUS LA CHEMISE (09/12/2026, demandé : « même dans un style casual on peut superposer chemise sous un pull » ;
  // arbitré : à 12° et moins, SEUIL_PULL_SUR_CHEMISE). La tenue porte une chemise de base pour seul haut, hors robe et hors Sport : le
  // conseil propose un pull du dressing d'abord, sinon de la capsule, parmi ceux que le moteur accepterait (candidatsDeRemplacement) et
  // aux conditions de R-S38 — pull fermé, ni sweat ni col roulé ; en contexte habillé, de rôle « base » ; sous une veste, fin hors hiver
  // (SEUIL_PULL_EPAIS). Sans pull à proposer, pas de conseil : il ne dit rien qu'on ne puisse faire tout de suite.
  const chemiseSeule = tops.length === 1 && tops[0].cat === "haut" && isShirtLike(tops[0]) && rolePieceOf(tops[0]) === "base";
  if (chemiseSeule && !hasOnepiece && occasion !== "sport" && weather.temp <= SEUIL_PULL_SUR_CHEMISE && !dismissed.has("pull_chemise")) {
    const avecVeste = pieces.some((i) => i.cat === "veste");
    const pullId = findSuggestedPiece(
      ["pull"],
      (i) =>
        fermetureMaille(i) === "fermée" &&
        !estSweat(i) &&
        !isColRoule(i) &&
        (!dressy || rolePieceOf(i) === "base") &&
        (!avecVeste || weather.temp <= SEUIL_PULL_EPAIS || !estPullEpais(i))
    );
    // Texte validé par la propriétaire le 10/12/2026. L'écran Tenue y ajoute « Touche le + pour l'ajouter. » quand le pull est posé
    // dans la composition (TenuesScreen, conseilPull).
    if (pullId != null)
      proactives.push({
        key: "pull_chemise",
        text: "Glisse ta chemise sous un pull en la laissant dépasser, la tenue gagne en relief et en chaleur.",
        suggestedId: pullId,
      });
  }

  // R-S13 — contraste : total look noir sans accessoire coloré.
  const allBlack = clothing.length > 0 && clothing.every((i) => /noir/i.test(i.color));
  const hasColorAccessory = accessories.some((i) => isColorAccent(i.color));
  if (allBlack && !hasColorAccessory && !dismissed.has("color")) {
    proactives.push({
      key: "color",
      text: "Une touche de couleur réveillerait ce total look noir.",
      suggestedId: findSuggestedPiece(["bijou", "accessoire"], (i) => isColorAccent(i.color)),
    });
  }

  // R-S14 — soirée fraîche : exclue en Cocooning (R-B12), pas de sens à suggérer une veste chez soi.
  // Télétravail aussi (02/10/2026, signalé : « à prévoir » avec un blazer pour une journée chez soi).
  const chezSoi = estContexteMaison(occasion, workMode);
  // Une maille qui se porte PAR-DESSUS compte comme la couche du soir (14/10/2026, signalé : une tenue Sport avec un sweat à capuche
  // zippé recevait « ajoute une veste ») : maille ouverte (gilet, cardigan, zippé — fermetureMaille) ou sweat à capuche, toutes
  // occasions. Un pull simple, enfilé sous rien, ne compte pas : c'est le haut, pas une couche en plus.
  const hasOuterwear = pieces.some((i) => i.cat === "veste" || i.cat === "manteau" || estCoucheDuSoir(i));
  // LA TEMPÉRATURE DU SOIR (01/11/2026, demandé : « si le conseil s'affiche parce que la température a été vérifiée pour le soir on est
  // ok, sinon il faut vérifier la température de fin de journée ») : la minimale de la soirée quand la prévision la donne
  // (Weather.tempSoir), sinon la température du jour — et le texte ne parle alors plus du soir (fraicheurDuSoir).
  const tempReference = weather.tempSoir ?? weather.temp;
  if (!chezSoi && tempReference <= SEUIL_SOIREE_FRAICHE && !hasOuterwear && !dismissed.has("veste_soir")) {
    // Occasion sport (recette 25/08/2026, signalé : blazer structuré
    // suggéré sur une tenue baskets + short cycliste) — préférence molle
    // pour une veste décontractée (formalityOf <= 1, ex. coupe-vent/
    // bomber) plutôt qu'un blazer structuré, jamais exclusive : repli sur
    // n'importe quelle veste si le pool n'a aucune option décontractée
    // (même esprit que R-B16/R-S16, findSuggestedPiece ne permettant pas
    // ce classement par préférence).
    const vesteManteauCandidates = candidatesDuMoteur(["veste", "manteau"])
      .filter((i) => !pieceIds.has(i.id) && !hasSameSlot(i) && estDeSaison(i, weather))
      .sort(dressingDAbord);
    const decontracte = occasion === "sport" ? vesteManteauCandidates.filter((i) => formalityOf(i) <= 1) : [];
    // Sous SEUIL_MANTEAU (19/10/2026), un manteau passe devant une veste : par grand froid, une veste ne suffit pas.
    const parLeFroid = tempReference < SEUIL_MANTEAU ? vesteManteauCandidates.filter((i) => i.cat === "manteau") : [];
    // En Sport, le hoodie d'abord (17/10/2026, signalé : « on avait convenu d'afficher directement un hoodie s'il y en a un dans la
    // capsule » — la tenue Sport montrait une silhouette de blazer à ajouter). Une maille qui se porte par-dessus (estCoucheDuSoir :
    // sweat à capuche, zippé, gilet), du dressing ou de la capsule, passe devant toute veste ; sans elle, la règle d'avant.
    const coucheSport =
      occasion === "sport"
        ? candidatesDuMoteur(["pull"])
            .filter((i) => !pieceIds.has(i.id) && estCoucheDuSoir(i) && estDeSaison(i, weather))
            .sort((a, b) => Number(/capuche|hoodie/i.test(`${b.subtype ?? ""} ${b.name}`)) - Number(/capuche|hoodie/i.test(`${a.subtype ?? ""} ${a.name}`)) || dressingDAbord(a, b))
        : [];
    // Sous SEUIL_MANTEAU, JAMAIS une veste à la place du manteau (12/11/2026, signalé : « la veste courte en tweed n'est pas un manteau,
    // ici la recommandation aurait été d'ajouter un manteau ») : sans manteau admis, rien n'est suggéré ici — l'écran propose alors un
    // manteau de la capsule, ou d'en ajouter un au dressing. Le Sport garde sa couche à lui (coucheSport).
    const froid = tempReference < SEUIL_MANTEAU;
    proactives.push({
      key: "veste_soir",
      text: `N'hésite pas à compléter cette tenue avec ${froid ? "un manteau" : "une veste"}, ${fraicheurDuSoir(weather)}.`,
      suggestedId: (coucheSport.length ? coucheSport : decontracte.length ? decontracte : froid ? parLeFroid : vesteManteauCandidates)[0]?.id,
    });
  }

  return { score, badge, adjustMessage, proactives, regles: trace };
}

/**
 * Tenue complète obligatoire (module "Comment porter cette pièce ?",
 * précision 13/08/2026 du brief 19/08/2026) : jamais un "look" incomplet
 * (ex. chaussures+sac+bijou seuls, haut+accessoire seul). Structure
 * minimale requise : haut/pull + bas, OU robe/combinaison + chaussures —
 * veste/sac/bijou/accessoire viennent toujours en complément éventuel,
 * jamais en substitut. Ce filtre détermine directement le comptage
 * "occasion couverte" (une occasion n'est couverte que si au moins une
 * tenue complète existe pour elle, jamais une compatibilité seulement
 * théorique).
 */
export function isCompleteOutfit(items: Item[]): boolean {
  const cats = new Set(items.map((i) => i.cat));
  if (!cats.has("chaussures")) return false;
  if (cats.has("robe") || cats.has("combinaison")) return true;
  const hasTop = cats.has("haut") || cats.has("pull");
  const hasBottom = BOTTOMS.some((c) => cats.has(c));
  return hasTop && hasBottom;
}

/**
 * Ce qui manque à une tenue pour remplir la structure minimale ci-dessus,
 * dans les clés de `missingCats` (outfitCopy.MISSING_LABELS) — la même règle
 * qu'isCompleteOutfit, dite pièce par pièce (27/09/2026, statut de la tenue
 * du jour). Vide pour une tenue complète.
 */
export function categoriesManquantes(items: Item[]): ("haut" | "bas" | "chaussures")[] {
  const cats = new Set(items.map((i) => i.cat));
  const manquantes: ("haut" | "bas" | "chaussures")[] = [];
  if (!cats.has("robe") && !cats.has("combinaison")) {
    if (!cats.has("haut") && !cats.has("pull")) manquantes.push("haut");
    if (!BOTTOMS.some((c) => cats.has(c))) manquantes.push("bas");
  }
  if (!cats.has("chaussures")) manquantes.push("chaussures");
  return manquantes;
}

/**
 * Dimension par laquelle une idée se distingue des idées déjà retenues de sa
 * section (cf. selectDiverseVariations). Sert deux fois : à départager les
 * candidats à score équivalent, et à titrer la card sur une différence
 * réellement observable plutôt que sur un rang de formalité (recette
 * 26/08/2026, signalé : trois idées perçues comme la même tenue).
 */
export type DiversityAxis = "layer" | "bottom" | "color" | "shoes" | null;

/** Une combinaison valide autour d'une pièce pivot, pour une occasion donnée. */
export interface ItemOutfitVariation {
  occasion: OccasionKey;
  ids: number[];
  score: number;
  /** Renseigné par la sélection finale — null pour la première idée d'une section (retenue sur son seul score). */
  axis?: DiversityAxis;
}

/**
 * Écart de score toléré pour préférer un look plus diversifié (recette
 * 26/08/2026). Mesuré sur la section "Quotidien" d'un t-shirt, capsule Été :
 * au meilleur score strict, 6 candidats mais UNE SEULE famille de bas — la
 * diversité y est mathématiquement impossible ; à 5 points près, 18
 * candidats couvrant les 4 familles. 10 points n'apporteraient qu'un type de
 * chaussures de plus pour le double de concession. La dégradation maximale
 * est donc bornée à 5 points sur 115, soit 4,3%, et n'est jamais consentie
 * sans contrepartie : à diversité égale, c'est toujours le score qui tranche.
 */
const DIVERSITY_SCORE_TOLERANCE = 5;

/** Famille de pièce structurante — dérivée de la seule catégorie, aucune donnée catalogue ajoutée. */
function bottomFamilyOf(items: Item[]): string | null {
  const onepiece = items.find((it) => it.cat === "robe" || it.cat === "combinaison");
  if (onepiece) return "onepiece";
  return items.find((it) => BOTTOMS.includes(it.cat))?.cat ?? null;
}

/** Famille de chaussures — le shoeType déjà porté par la pièce (catalogue statique comme vestiaire_universel). */
function shoeFamilyOf(items: Item[]): string | null {
  return items.find((it) => it.cat === "chaussures")?.shoeType ?? null;
}

/** Luminance relative d'un hex — sert uniquement à séparer les neutres entre eux (cf. colorFamilyOf). */
function luminanceOf(hex: string): number {
  const n = Number.parseInt((hex || "").replace("#", ""), 16);
  if (!Number.isFinite(n)) return 0.5;
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
}

/**
 * Famille de couleur du bas, dérivée du seul hex — aucune donnée ajoutée.
 * isNeutralColor() ne suffit pas ici : Sable, Crème et Taupe sont TOUS
 * neutres, donc indistinguables par ce test, alors que c'est précisément
 * entre eux que se joue le problème signalé ("trois looks beiges"). Une
 * pièce non neutre est identifiée par son nom de couleur ; une pièce neutre
 * l'est par sa bande de clarté, ce qui sépare Crème (L=0,87) de Taupe
 * (L=0,60) et de Marine (L=0,25), mais regroupe bien Sable (0,80) et Crème
 * — deux beiges que rien ne distingue à l'œil sur une vignette.
 */
function colorFamilyOf(items: Item[]): string | null {
  const bas = items.find((it) => it.cat === "robe" || it.cat === "combinaison") ?? items.find((it) => BOTTOMS.includes(it.cat));
  if (!bas) return null;
  if (!isNeutralColor(bas.color)) return "teinte:" + bas.color.toLowerCase();
  const l = luminanceOf(bas.hex);
  return "neutre:" + (l >= 0.7 ? "clair" : l >= 0.45 ? "moyen" : "foncé");
}

/** Présence d'une couche supplémentaire (veste/manteau). */
function hasLayer(items: Item[]): boolean {
  return items.some((it) => OUTERWEAR_CATS.includes(it.cat));
}

/**
 * Sélection finale des idées affichées (recette 26/08/2026) — remplace un
 * simple "3 meilleurs scores", qui produisait trois quasi-jumelles : la
 * déduplication par structuralKeyOf garantit au moins une pièce différente,
 * jamais une différence PERCEPTIBLE, et les scores sont très souvent ex
 * æquo (6 candidats à 115 sur une même section), si bien que l'ordre retenu
 * n'était en pratique que l'ordre de tirage.
 *
 * Ordre de priorité strict — validité, puis qualité, puis diversité :
 * 1. les candidats sont ceux déjà produits, validés et scorés par le moteur ;
 *    rien n'est composé, modifié ou complété ici ;
 * 2. seuls les candidats à DIVERSITY_SCORE_TOLERANCE près du meilleur sont
 *    éligibles, la première idée restant la mieux scorée comme avant ;
 * 3. entre éligibles, on maximise la distance de diversité ; à distance
 *    égale c'est le score qui tranche, puis l'ordre de tirage.
 *
 * Les quatre dimensions sont pondérées 8/4/2/1 pour être strictement
 * lexicographiques (8 > 4+2+1) dans l'ordre demandé : famille de bas,
 * famille de chaussures, famille de couleur, présence d'une couche.
 *
 * Une distance nulle signifie "ce look ne se distingue par aucune dimension
 * perceptible" : il est écarté, quitte à ne retourner qu'une ou deux idées.
 * Jamais de troisième quasi-doublon pour atteindre un compte rond.
 */
function selectDiverseVariations(
  candidates: ItemOutfitVariation[],
  pool: Item[],
  limit: number
): ItemOutfitVariation[] {
  if (candidates.length <= 1) return candidates.slice(0, limit);
  const itemsOf = (v: ItemOutfitVariation) => v.ids.map((id) => pool.find((p) => p.id === id)).filter((p): p is Item => Boolean(p));
  const traits = new Map(
    candidates.map((v) => {
      const items = itemsOf(v);
      return [v, { bottom: bottomFamilyOf(items), shoes: shoeFamilyOf(items), color: colorFamilyOf(items), layer: hasLayer(items) }];
    })
  );

  const byScore = [...candidates].sort((a, b) => b.score - a.score);
  const floor = byScore[0].score - DIVERSITY_SCORE_TOLERANCE;
  const eligible = byScore.filter((v) => v.score >= floor);

  const used = new Set<ItemOutfitVariation>([byScore[0]]);
  const selected: ItemOutfitVariation[] = [{ ...byScore[0], axis: null }];
  const taken = [traits.get(byScore[0])!];

  while (selected.length < limit) {
    // `eligible` est trié par score décroissant : le premier candidat de
    // distance maximale rencontré est donc déjà le mieux scoré à cette
    // distance — le tri fait office de départage, sans second critère.
    let best: { v: ItemOutfitVariation; axis: DiversityAxis; d: number } | null = null;
    for (const v of eligible) {
      if (used.has(v)) continue;
      const t = traits.get(v)!;
      // Une dimension compte comme nouvelle si AUCUNE idée déjà retenue ne la partage.
      const newBottom = t.bottom != null && taken.every((x) => x.bottom !== t.bottom);
      const newShoes = t.shoes != null && taken.every((x) => x.shoes !== t.shoes);
      const newColor = t.color != null && taken.every((x) => x.color !== t.color);
      const newLayer = taken.every((x) => x.layer !== t.layer);
      const d = (newBottom ? 8 : 0) + (newShoes ? 4 : 0) + (newColor ? 2 : 0) + (newLayer ? 1 : 0);
      if (d === 0) continue;
      // Les poids classent les candidats dans l'ordre de priorité demandé
      // (bas > chaussures > couleur > couche) ; l'axe retenu pour le TITRE
      // suit un autre ordre, celui de ce qui se raconte le mieux : une veste
      // en plus se voit avant un changement de type de chaussures.
      const axis: DiversityAxis = newLayer ? "layer" : newBottom ? "bottom" : newColor ? "color" : "shoes";
      if (!best || d > best.d) best = { v, axis, d };
    }
    if (!best) break;
    used.add(best.v);
    selected.push({ ...best.v, axis: best.axis });
    taken.push(traits.get(best.v)!);
  }
  return selected;
}

/**
 * Génère plusieurs combinaisons valides autour d'une pièce pivot,
 * regroupées par occasion (module "Comment porter cette pièce ?", recette
 * 19/08/2026). Réutilise generateOutfit tel quel — jamais un second moteur
 * — en tirant plusieurs fois par occasion et en ne retenant que les
 * résultats contenant la pièce pivot. Dédoublonne par ensemble de pièces
 * STRUCTURANTES (haut/bas/robe/veste/manteau/chaussures) : deux looks ne
 * différant que par un sac/bijou/accessoire comptent comme le même look.
 * Jamais de permutations exhaustives : plafonds configurables, par défaut
 * 3 looks max par occasion, 18 au total.
 */
/**
 * UNE VESTE OU UN MANTEAU OUVERT DANS « LES IDÉES DE TENUES » (27/09/2026,
 * signalé : « Pas encore assez de pièces compatibles » sur un manteau).
 *
 * generateOutfit ne choisit presque jamais de manteau — seulement par-dessus
 * une chemise en Rendez-vous important, ou pour compenser un haut dont la
 * température minimale est au-dessus de la météo, ce qui ne vaut que pour
 * les pièces du catalogue. Un manteau du dressing n'apparaissait donc dans
 * aucun tirage, et son écran restait vide. La règle du moteur n'est PAS
 * changée (la tenue du jour et Planifier restent tels quels) : seul ce
 * module, quand la pièce ouverte est une veste ou un manteau et qu'un tirage
 * ne l'a pas retenue, la porte par-dessus la tenue tirée — si :
 *   · sa saison est celle de la météo de la capsule (weather.seasons) ;
 *   · sa plage de température, quand elle en a une, couvre cette météo ;
 *   · l'occasion l'admet (applySportCocooningFilter : ni Sport ni Cocooning
 *     pour un vêtement de dessus) ;
 *   · la tenue n'a pas déjà la même fonction — un autre manteau pour un
 *     manteau ; une veste, un manteau ou un calque pour une veste (même rôle
 *     de superposition, cf. generateOutfit).
 * Rend null sinon.
 */
function porterParDessus(ids: number[], pivot: Item, pool: Item[], occasion: OccasionKey, weather: Weather): number[] | null {
  if (!OUTERWEAR_CATS.includes(pivot.cat)) return null;
  if (!estDeSaison(pivot, weather)) return null;
  if (pivot.meteoMinTemp != null && weather.temp < pivot.meteoMinTemp) return null;
  if (pivot.meteoMaxTemp != null && weather.temp > pivot.meteoMaxTemp) return null;
  if (!applySportCocooningFilter([pivot], occasion).length) return null;
  const pieces = ids.map((id) => pool.find((p) => p.id === id)).filter((p): p is Item => Boolean(p));
  // R-B24 : une veste de sport ne se pose pas sur une robe ni sur une combinaison.
  if (vetementDeSport(pivot) && pieces.some((p) => p.cat === "robe" || p.cat === "combinaison")) return null;
  const dejaCouvert =
    pivot.cat === "manteau"
      ? pieces.some((p) => p.cat === "manteau")
      : pieces.some((p) => OUTERWEAR_CATS.includes(p.cat) || (TOP_LAYER_CATS.includes(p.cat) && rolePieceOf(p) === "calque"));
  if (dejaCouvert) return null;
  return [...ids, pivot.id];
}

/**
 * UNE MAILLE OUVERTE (CARDIGAN, GILET) DANS « LES IDÉES DE TENUES » (14/11/2026, signalé : « Cardigan structuré » dans la capsule,
 * « Pas encore assez de pièces compatibles » ; correctif accepté par la propriétaire). Même défaut que le manteau du 27/09/2026 : le
 * moteur ne pose un calque qu'une fois sur trois environ (R-B8, Math.random() < 0.35), seulement sur un haut « base », sans veste et hors
 * contexte habillé — avec des styles Classique chic et Casual chic, la plupart des tirages ont une veste ou sont habillés, et le cardigan
 * n'entrait presque jamais. La règle du moteur n'est PAS changée (tenue du jour, Planifier inchangés) : seul ce module, quand la pièce
 * ouverte est une maille OUVERTE et qu'un tirage ne l'a pas retenue, la porte par-dessus la tenue tirée — aux mêmes conditions que R-B8
 * et R-B5, plus celles du vêtement de dessus :
 *   · sa saison est celle de la météo de la capsule, sa plage de température la couvre ;
 *   · l'occasion n'est pas habillée (isDressy : jamais de calque en contexte habillé, R-B8) et l'admet (applySportCocooningFilter) ;
 *   · la tenue a un haut « base » ou une robe dessous (R-B5 : un calque sur une robe, hors habillé) ;
 *   · la tenue n'a ni autre maille ni autre calque.
 * Une VESTE tirée (le moteur en pose une par temps frais : à 12 °C, six tirages sur six dans le test) PREND LA PLACE du cardigan : même
 * rôle de couche, jamais les deux ensemble (R-B8). Un manteau, lui, reste par-dessus.
 * Rend null sinon.
 */
function porterMailleOuverte(ids: number[], pivot: Item, pool: Item[], occasion: OccasionKey, weather: Weather): number[] | null {
  if (fermetureMaille(pivot) !== "ouverte") return null;
  if (!estDeSaison(pivot, weather)) return null;
  if (pivot.meteoMinTemp != null && weather.temp < pivot.meteoMinTemp) return null;
  if (pivot.meteoMaxTemp != null && weather.temp > pivot.meteoMaxTemp) return null;
  if (isDressy(occasion)) return null;
  if (!applySportCocooningFilter([pivot], occasion).length) return null;
  const pieces = ids.map((id) => pool.find((p) => p.id === id)).filter((p): p is Item => Boolean(p));
  const dessous = pieces.some((p) => (p.cat === "haut" && rolePieceOf(p) === "base") || p.cat === "robe");
  if (!dessous) return null;
  // R-B26 : jamais une maille ouverte sur une robe pull.
  if (pieces.some(estRobePull)) return null;
  const dejaCouvert = pieces.some((p) => p.cat === "pull" || (TOP_LAYER_CATS.includes(p.cat) && rolePieceOf(p) === "calque"));
  if (dejaCouvert) return null;
  const vestes = new Set(pieces.filter((p) => p.cat === "veste").map((p) => p.id));
  return [...ids.filter((id) => !vestes.has(id)), pivot.id];
}

export function getOutfitsForItem(
  pivotId: number,
  pool: Item[],
  weather: Weather,
  preferredHexes: string[] = [],
  opts: {
    maxPerOccasion?: number;
    maxTotal?: number;
    attemptsPerOccasion?: number;
    /** Levier d'audit : `false` reproduit l'avant du 14/11/2026 (une maille ouverte jamais portée par-dessus, porterMailleOuverte). */
    mailleOuverteParDessus?: boolean;
  } = {},
  gender: "femme" | "homme" | null = null,
  /** Saison de la capsule dont `pool` est issu — cf. generateOutfit. L'écran « Comment porter cette pièce ? » raisonne toujours sur une saison de capsule explicite. */
  capsuleSeason?: CapsuleSeason | null,
  /** Colorimétrie du profil — cf. generateOutfit ; la teinte du pivot y est tenue pour accordée (colorimetriePourPivot). */
  colorimetrie?: ColorimetrieMoteur | null
): ItemOutfitVariation[] {
  const pivot = pool.find((i) => i.id === pivotId);
  if (!pivot) return [];
  const coloPivot = colorimetriePourPivot(colorimetrie ?? null, pivot);

  const maxPerOccasion = opts.maxPerOccasion ?? 3;
  const maxTotal = opts.maxTotal ?? 18;
  // 30 -> 60 (recette 26/08/2026) : sert UNIQUEMENT à enrichir le vivier de
  // candidats offert au reclassement par diversité, jamais à modifier la
  // génération, la validation ou le scoring — chaque tirage passe exactement
  // les mêmes filtres qu'avant. Sans cela, les occasions peu couvertes
  // n'offrent pas de quoi diversifier : "Voyage" passe de 2 à 6 candidats.
  // Coût mesuré à l'ouverture de l'écran (10 occasions, une passe mémoïsée) :
  // 23 ms -> 37 ms.
  const attemptsPerOccasion = opts.attemptsPerOccasion ?? 60;
  const structuralCats: CategoryKey[] = [...CLOTHING_CATS, "chaussures"];

  // La préférence de palette (R-S10) n'est censée être qu'une inclination
  // molle dans generateOutfit — mais ici, où l'on ne retient que les tirages
  // contenant précisément pivotId, elle devient de fait un blocage dur dès
  // que la couleur du pivot n'est pas dans la palette et qu'une alternative
  // de la palette existe dans sa catégorie : hautPreferred (et équivalents)
  // exclut alors systématiquement le pivot à CHAQUE tentative, sur toutes
  // les occasions — d'où "pas encore assez de combinaisons" même avec un
  // dressing par ailleurs bien fourni. On traite donc la teinte du pivot
  // comme faisant partie de la palette pour cet appel uniquement, sans
  // changer le comportement de generateOutfit lui-même.
  const effectiveHexes = pivot.hex && !preferredHexes.includes(pivot.hex) ? [...preferredHexes, pivot.hex] : preferredHexes;

  const structuralKeyOf = (ids: number[]): string =>
    ids
      .filter((id) => {
        const it = pool.find((p) => p.id === id);
        return it && structuralCats.includes(it.cat);
      })
      .sort((a, b) => a - b)
      .join(",");

  const results: ItemOutfitVariation[] = [];
  const seenKeys = new Set<string>();

  for (const [occasion] of OCCASIONS) {
    if (results.length >= maxTotal) break;
    const candidates: ItemOutfitVariation[] = [];
    const localSeen = new Set<string>();
    for (let attempt = 0; attempt < attemptsPerOccasion; attempt++) {
      const tirage = generateOutfit(pool, weather, occasion, "Présentiel", "Verre", effectiveHexes, gender, undefined, pivotId, capsuleSeason, undefined, coloPivot).ids;
      const ids = tirage.includes(pivotId)
        ? tirage
        : (porterParDessus(tirage, pivot, pool, occasion, weather) ??
          (opts.mailleOuverteParDessus === false ? null : porterMailleOuverte(tirage, pivot, pool, occasion, weather)));
      if (!ids) continue;
      const key = structuralKeyOf(ids);
      if (seenKeys.has(key) || localSeen.has(key)) continue;
      const outfitItems = ids.map((id) => pool.find((p) => p.id === id)).filter((p): p is Item => Boolean(p));
      if (!isCompleteOutfit(outfitItems)) continue;
      localSeen.add(key);
      const { score } = computeLookScore(outfitItems, occasion, preferredHexes, null, new Set(), weather, "Présentiel", "Verre", [], colorimetrie);
      candidates.push({ occasion, ids, score });
    }
    const top = selectDiverseVariations(candidates, pool, Math.min(maxPerOccasion, maxTotal - results.length));
    top.forEach((c) => seenKeys.add(structuralKeyOf(c.ids)));
    results.push(...top);
  }

  return results;
}

/**
 * Titres différenciants par occasion, du plus décontracté au plus habillé
 * (recette 26/08/2026, "Idées de tenues" section 4 — signalé : plusieurs
 * variantes d'une même occasion affichaient exactement le même titre,
 * ex. "Une touche soignée" répété 3 fois sous "Date"). Choisis par
 * styleTitleFor() selon le rang de formalité réel de chaque variante parmi
 * ses semblables (outfitFormality), jamais par index arbitraire : le titre
 * reflète une vraie différence entre les tenues plutôt qu'une rotation
 * cosmétique.
 *
 * Les titres décrivent la TENUE (accord au féminin de « tenue »), jamais la personne (25/11/2026, signalé sur un profil homme :
 * « Féminine et minimaliste » dans « Et si on changeait de style ? ») : « Féminine » devient « Soignée » (date) et « Élégante »
 * (événement perso), mêmes rangs de formalité. Aucun titre ne dépend du genre.
 */
const OCCASION_STYLE_TITLES: Partial<Record<OccasionKey, string[]>> = {
  quotidien: ["Simple et facile à porter", "Décontractée mais affirmée", "Un cran plus habillée"],
  travail_formel: ["Structurée sans rigidité", "Professionnelle et posée", "Formelle et affirmée"],
  date: ["Décontractée chic", "Soignée et minimaliste", "Plus habillée"],
  soiree: ["Décontractée du soir", "Chic sans en faire trop", "Sophistiquée"],
  sport: ["Confortable avant tout", "Technique et soignée", "Prête à performer"],
  cocooning: ["Relâchée à la maison", "Confortable et structurée", "Cocooning chic"],
  voyage: ["Pratique avant tout", "Confortable et soignée", "Prête pour toutes les étapes"],
  evenement_perso: ["Soignée sans excès", "Élégante et posée", "À la hauteur de l'occasion"],
};

const DEFAULT_STYLE_TITLES = ["Une tenue simple", "Une tenue équilibrée", "Une tenue plus habillée"];

/**
 * Phrase éditoriale d'une tenue seule, pour une occasion (01/10/2026) : le
 * titre NEUTRE de la table ci-dessus — celui que styleTitleFor donne à la
 * première idée d'une occasion, sans promesse de progression. Sert aux cartes
 * de « Ton dressing peut déjà faire plus », où aucune pièce pivot ni variante
 * n'existe. Aucune règle de génération n'est touchée.
 */
export function titreEditorialOccasion(occasion: OccasionKey): string {
  const tiers = OCCASION_STYLE_TITLES[occasion] || DEFAULT_STYLE_TITLES;
  const titre = tiers[1] ?? tiers[0];
  // Une virgule pour respirer (04/10/2026), sur cette carte seulement : le titre de la table sert aussi aux écrans Tenue.
  return titre === "Chic sans en faire trop" ? "Chic, sans en faire trop" : titre;
}

/**
 * Formalité moyenne des pièces vêtement/chaussures d'un look, hors pivot
 * (recette 26/08/2026) — sert uniquement à classer entre elles les
 * variantes d'une même occasion, de la plus décontractée à la plus
 * habillée, pour leur attribuer des titres réellement différenciants.
 */
export function outfitFormality(items: Item[], pivotId: number): number {
  const clothingLike = items.filter((it) => it.id !== pivotId && (CLOTHING_CATS.includes(it.cat) || it.cat === "chaussures"));
  if (!clothingLike.length) {
    const pivot = items.find((it) => it.id === pivotId);
    return pivot ? formalityOf(pivot) : 0;
  }
  return clothingLike.reduce((sum, it) => sum + formalityOf(it), 0) / clothingLike.length;
}

/**
 * Titre d'une idée (recette 26/08/2026 — signalé : "Simple et facile à
 * porter" / "Décontractée mais affirmée" attribués à deux tenues de
 * formalité STRICTEMENT identique). L'ancienne version dérivait le titre du
 * seul rang de formalité ; sur valeurs égales, le tri est arbitraire, et
 * l'écran annonçait donc un dégradé que les données ne portaient pas.
 *
 * Le titre décrit désormais la différence par laquelle l'idée a été retenue
 * (`axis`, cf. selectDiverseVariations) — donc toujours quelque chose
 * d'observable dans la composition affichée. Le repli sur la formalité n'est
 * conservé que pour un écart RÉEL (≥ 1 point), jamais entre ex æquo. La
 * première idée d'une section (axis null) garde le libellé neutre de son
 * occasion, sans promesse de progression.
 */
function styleTitleFor(occasion: OccasionKey, axis: DiversityAxis, items: Item[], pivotId: number, formalityGap: number): string {
  const tiers = OCCASION_STYLE_TITLES[occasion] || DEFAULT_STYLE_TITLES;
  const neutral = tiers[1] ?? tiers[0];
  const others = items.filter((it) => it.id !== pivotId);

  if (axis === "layer") {
    const layer = others.find((it) => OUTERWEAR_CATS.includes(it.cat));
    if (layer) return `Avec ${indefiniteArticle(layer)} ${pieceBase(layer)}`;
  }
  if (axis === "bottom") {
    const bas = others.find((it) => it.cat === "robe" || it.cat === "combinaison") ?? others.find((it) => BOTTOMS.includes(it.cat));
    if (bas) return `Avec ${indefiniteArticle(bas)} ${pieceBase(bas)}`;
  }
  if (axis === "color") {
    const bas = others.find((it) => it.cat === "robe" || it.cat === "combinaison") ?? others.find((it) => BOTTOMS.includes(it.cat));
    if (bas) {
      if (!isNeutralColor(bas.color)) return "Version plus contrastée";
      const l = luminanceOf(bas.hex);
      return l >= 0.7 ? "Version claire" : l >= 0.45 ? "Version tout en nuances" : "Version plus foncée";
    }
  }
  if (axis === "shoes") {
    const sh = others.find((it) => it.cat === "chaussures");
    if (sh?.shoeType) return `Version ${sh.shoeType.toLowerCase()}`;
  }
  // Écart de formalité réel uniquement — jamais un titre de progression
  // inventé entre deux tenues de formalité identique.
  if (formalityGap >= 1) return "Version plus habillée";
  if (formalityGap <= -1) return "Version plus décontractée";
  return neutral;
}

/** Repli minimal par occasion (phrase) — cas rare où même une description par énumération n'a rien à dire (pivot + chaussures seuls). */
const OCCASION_VARIATION_BASE: Partial<Record<OccasionKey, string>> = {
  quotidien: "Simple et facile à porter au quotidien.",
  travail_formel: "Structurée pour le bureau.",
  date: "Une touche soignée pour un rendez-vous.",
  soiree: "Parfaite pour une soirée entre amis.",
  sport: "Confortable et technique.",
  cocooning: "Décontractée, pensée pour la maison.",
  voyage: "Pratique et confortable pour se déplacer.",
  evenement_perso: "À la hauteur d'une cérémonie.",
};

/** Clôture de phrase par occasion, plusieurs variantes pour éviter la répétition entre les looks d'une même section (précision 13/08/2026 du brief 19/08/2026). */
const OCCASION_CLOSERS: Partial<Record<OccasionKey, string[]>> = {
  quotidien: ["pour un look simple et facile à porter.", "pour une allure décontractée au quotidien."],
  travail_formel: ["pour une allure structurée au bureau.", "pour un rendu soigné et professionnel."],
  date: ["pour une touche plus soignée pour ce rendez-vous.", "pour une allure élégante sans être trop habillée."],
  soiree: ["pour une soirée entre amis.", "pour une allure plus détendue en soirée."],
  sport: ["confortable et technique."],
  cocooning: ["pour une allure relâchée à la maison."],
  voyage: ["pratique et confortable pour se déplacer."],
  evenement_perso: ["à la hauteur de l'occasion."],
};

/** Catégories dont le sous-type est déjà un nom complet (ex. "Chemise", "Blazer", "Sandales plates") — jamais préfixé par le libellé générique de la catégorie, contrairement aux catégories à sous-type "modificateur" (ex. jupe: "Midi"). */
const NOUN_SUBTYPE_CATS = new Set<CategoryKey>(["haut", "pull", "veste", "manteau", "chaussures", "sac", "bijou", "accessoire", "combinaison"]);

/** Nom compact d'une pièce, sans couleur (ex. "t-shirt", "pantalon fluide"). */
function pieceBase(it: Item): string {
  const catLabel = (CATLABEL[it.cat] || it.name).toLowerCase();
  const subtypeLower = it.subtype?.trim().toLowerCase();
  if (subtypeLower && NOUN_SUBTYPE_CATS.has(it.cat)) {
    return subtypeLower;
  }
  if (subtypeLower && (subtypeLower === catLabel || subtypeLower.startsWith(catLabel + " "))) {
    // Évite le doublon "pantalon pantalon(...)" — non seulement quand le
    // sous-type EST le nom générique de la catégorie (ex. "Pantalon"), mais
    // aussi quand il commence par ce nom (ex. "Pantalon fluide" pour la
    // catégorie pantalon, correctif 20/08/2026 : la vérification d'égalité
    // stricte seule laissait passer "pantalon pantalon fluide").
    return subtypeLower;
  }
  if (subtypeLower) return `${catLabel} ${subtypeLower}`;
  return catLabel;
}

/**
 * Genre/nombre grammatical d'une pièce (recette 22/08/2026, brief design
 * "Comment porter cette pièce" section 6 — accord naturel plutôt que "en
 * {couleur}" invariable). Dérivé des données structurées (cat/subtype),
 * jamais d'une analyse du texte généré — fiable même sur un nom de pièce
 * imprévisible. Pour les catégories où le sous-type MODIFIE le nom
 * générique (ex. "jean droit"), le genre reste celui de la catégorie
 * (tête du groupe nominal). Pour celles où le sous-type REMPLACE le nom
 * générique (NOUN_SUBTYPE_CATS), chaque sous-type a son propre genre.
 */
const SUBTYPE_GENDER: Partial<Record<CategoryKey, Record<string, NounInfo>>> = {
  haut: {
    "t-shirt": { gender: "m" }, top: { gender: "m" }, "débardeur": { gender: "m" }, chemise: { gender: "f" },
    chemisier: { gender: "m" }, blouse: { gender: "f" }, polo: { gender: "m" }, sweat: { gender: "m" },
  },
  pull: { pull: { gender: "m" }, gilet: { gender: "m" }, cardigan: { gender: "m" }, "col roulé": { gender: "m" } },
  veste: {
    blazer: { gender: "m" }, "veste légère": { gender: "f" }, perfecto: { gender: "m" },
    "veste en jean": { gender: "f" }, surchemise: { gender: "f" },
  },
  manteau: {
    manteau: { gender: "m" }, trench: { gender: "m" }, caban: { gender: "m" },
    doudoune: { gender: "f" }, parka: { gender: "f" }, "imperméable": { gender: "m" },
  },
  chaussures: {
    baskets: { gender: "f", plural: true }, bottines: { gender: "f", plural: true }, bottes: { gender: "f", plural: true },
    escarpins: { gender: "m", plural: true }, sandales: { gender: "f", plural: true }, "sandales à talons": { gender: "f", plural: true },
    espadrilles: { gender: "f", plural: true }, mocassins: { gender: "m", plural: true }, ballerines: { gender: "f", plural: true },
    "chaussures d'intérieur": { gender: "f", plural: true },
  },
  sac: {
    "sac à main": { gender: "m" }, cabas: { gender: "m" }, "bandoulière": { gender: "f" },
    pochette: { gender: "f" }, "sac à dos": { gender: "m" }, "sac de sport": { gender: "m" },
  },
  bijou: {
    collier: { gender: "m" }, "boucles d'oreilles": { gender: "f", plural: true }, bracelet: { gender: "m" },
    bague: { gender: "f" }, montre: { gender: "f" },
  },
  accessoire: {
    ceinture: { gender: "f" }, foulard: { gender: "m" }, "écharpe": { gender: "f" }, chapeau: { gender: "m" },
    casquette: { gender: "f" }, lunettes: { gender: "f", plural: true }, collants: { gender: "m", plural: true },
    "chaussettes hautes": { gender: "f", plural: true }, gourde: { gender: "f" },
  },
  combinaison: { combinaison: { gender: "f" }, combishort: { gender: "m" }, salopette: { gender: "f" } },
};

/** Genre grammatical d'une pièce, exposé (recette 26/08/2026, "Jamais porté" → accord au vêtement, PieceScreen) — même détection que le reste des descriptions de tenues, jamais un second moteur d'accord. */
export function nounInfoOf(it: Item): NounInfo {
  const catInfo = CAT_GENDER[it.cat] || { gender: "m" as const };
  if (!NOUN_SUBTYPE_CATS.has(it.cat)) return catInfo;
  const sub = it.subtype?.trim().toLowerCase();
  const info = sub && SUBTYPE_GENDER[it.cat]?.[sub];
  return info || catInfo;
}

/**
 * « porté », « portée », « portés », « portées » — le participe accordé à la
 * pièce, genre ET nombre (26/09/2026, signalé : « Jamais portée » pour des
 * bottines). Une paire de chaussures porte son type dans shoeType plutôt que
 * dans subtype : il est lu en repli, sans quoi des mocassins seraient
 * accordés au féminin de « chaussures ».
 */
export function participePorte(it: Item): string {
  const info = it.cat === "chaussures" && !it.subtype && it.shoeType ? nounInfoOf({ ...it, subtype: it.shoeType }) : nounInfoOf(it);
  return "porté" + (info.gender === "f" ? "e" : "") + (info.plural ? "s" : "");
}

/** Le même, avec la majuscule d'un début de libellé : « Portées 3 fois ». */
export const participePorteMaj = (it: Item) => {
  const p = participePorte(it);
  return p.charAt(0).toUpperCase() + p.slice(1);
};

/**
 * Genre et nombre du NOM AFFICHÉ d'une pièce, lu sur ses premiers mots
 * (27/09/2026, titre « Comment porter ton manteau chocolat ? »). Pas
 * nounInfoOf : celui-ci accorde un groupe nominal construit depuis
 * cat/subtype, alors qu'ici l'article précède le nom tel que l'utilisatrice
 * l'a saisi — une « Chemise blanche » rangée en haut sans sous-type lirait
 * « ton chemise ». Même table de genres que les descriptions de tenues,
 * complétée des noms courants absents des sous-types. Aucun mot reconnu :
 * null, et l'appelant choisit une formule sans article — jamais un accord
 * deviné.
 */
const NOMS_DE_PIECE: Record<string, NounInfo> = {
  ...Object.assign({}, ...Object.values(SUBTYPE_GENDER)),
  haut: { gender: "m" }, pantalon: { gender: "m" }, jean: { gender: "m" }, jupe: { gender: "f" },
  "jupe-culotte": { gender: "f" }, short: { gender: "m" }, bermuda: { gender: "m" }, legging: { gender: "m" },
  jogging: { gender: "m" }, pantacourt: { gender: "m" }, robe: { gender: "f" }, veste: { gender: "f" },
  blouson: { gender: "m" }, "tee-shirt": { gender: "m" }, tunique: { gender: "f" }, "marinière": { gender: "f" },
  body: { gender: "m" }, bustier: { gender: "m" }, hoodie: { gender: "m" }, "pull-over": { gender: "m" },
  kimono: { gender: "m" }, cape: { gender: "f" }, poncho: { gender: "m" }, sac: { gender: "m" },
  besace: { gender: "f" }, chaussures: { gender: "f", plural: true }, derbies: { gender: "m", plural: true },
  tongs: { gender: "f", plural: true }, mules: { gender: "f", plural: true }, sabots: { gender: "m", plural: true },
  bonnet: { gender: "m" }, gants: { gender: "m", plural: true }, "béret": { gender: "m" }, cravate: { gender: "f" },
  // 01/12/2026 (signalé : « Comment la porter » sous un cabas) : les sacs du catalogue.
  cabas: { gender: "m" }, panier: { gender: "m" }, pochette: { gender: "f" }, cuissardes: { gender: "f", plural: true },
};

export function nounInfoDuNom(nom: string): NounInfo | null {
  const bas = nom.trim().toLowerCase();
  let trouve: { cle: string; info: NounInfo } | null = null;
  for (const [cle, info] of Object.entries(NOMS_DE_PIECE)) {
    if ((bas === cle || bas.startsWith(cle + " ")) && (!trouve || cle.length > trouve.cle.length)) trouve = { cle, info };
  }
  return trouve?.info ?? null;
}

/** Accord d'une couleur partagée par plusieurs pièces jointes par "et" — toujours pluriel ; masculin dès qu'au moins une pièce est masculine ("le masculin l'emporte", règle standard du français). */
function agreeColorForGroup(colorName: string, items: Item[]): string {
  const gender: Gender = items.every((it) => nounInfoOf(it).gender === "f") ? "f" : "m";
  return agreeColor(colorName, { gender, plural: true });
}

/**
 * Articles accordés (correctif 26/08/2026, signalé : "le chaussures taupe").
 * L'accord de couleur était déjà géré par agreeColor, mais l'article restait
 * codé en dur dans les gabarits de phrase, ce qui produisait un masculin
 * systématique sur les pièces féminines ou plurielles. Élision devant
 * voyelle ou h muet pour l'article défini ("l'écharpe").
 */
function definiteArticle(it: Item, noun: string): string {
  const info = nounInfoOf(it);
  if (info.plural) return "les ";
  // Élision devant voyelle uniquement, jamais devant h : le français ne
  // permet pas de deviner l'aspiration depuis la graphie, et les noms de
  // pièces concernés sont aspirés ("le haut", pas "l'haut"). Un éventuel h
  // muet donnerait "le ..." — correct à l'usage, contrairement à l'inverse.
  if (/^[aeiouyàâäéèêëîïôöùûü]/i.test(noun)) return "l'";
  return info.gender === "f" ? "la " : "le ";
}

function indefiniteArticle(it: Item): string {
  const info = nounInfoOf(it);
  if (info.plural) return "des";
  return info.gender === "f" ? "une" : "un";
}

/** Libellé compact d'une pièce, toujours dérivé de ses données réelles — accord naturel de couleur ("pantalon noir", "baskets blanches"), jamais la construction invariable "en {couleur}". */
function pieceLabel(it: Item): string {
  const base = pieceBase(it);
  return it.color ? `${base} ${agreeColor(it.color, nounInfoOf(it))}` : base;
}

/**
 * Ordre de priorité pour choisir les 1-2 pièces les plus distinctives d'un
 * look (hors pivot) — la veste/le manteau et le bas/la robe sont ce qui
 * différencie le plus deux propositions autour d'une même pièce pivot.
 * Sac/bijou/accessoire en repli (recette 26/08/2026, "Idées de tenues"
 * section 6 : la description doit pouvoir citer concrètement "un sac noir"
 * ou "des bijoux dorés", pas seulement du vêtement) — seulement utilisés
 * quand aucune pièce vêtement/chaussures plus distinctive n'est disponible.
 */
const DESCRIPTION_PRIORITY: CategoryKey[] = [
  "veste", "manteau", "robe", "combinaison", "jupe", "pantalon", "jean", "short", "haut", "pull", "chaussures",
  "sac", "bijou", "accessoire",
];

/** Conseil de style d'un look (titre court + phrase), affiché en Zone 2 de la card (brief design 22/08/2026, section 5/7). */
export interface OutfitStyleInsight {
  title: string;
  sentence: string;
}

/**
 * Conseil de style court par look (titre + 1 phrase), généré par template
 * déterministe (jamais OpenAI) à partir des caractéristiques réelles des
 * pièces — jamais de texte générique type "Une alternative tout aussi
 * adaptée.", jamais une caractéristique non présente dans les données
 * (brief design 22/08/2026, section 7 : "ne pas inventer").
 *
 * Quand un vrai contraste de formalité existe entre deux pièces du look
 * (ex. un blazer structuré + des baskets), le conseil explique POURQUOI la
 * combinaison fonctionne plutôt que de simplement énumérer les pièces —
 * c'est la seule "raison" que les données permettent d'établir de façon
 * fiable (formalityOf, déjà la source de vérité du moteur pour R-B2/R-B3).
 * Sans ce contraste, repli sur une description par énumération (comme
 * avant). Le titre, lui, est toujours choisi séparément par styleTitleFor
 * à partir du rang de formalité réel de la variante parmi les `groupSize`
 * variantes de sa section occasion (`styleRank`, 0 = la plus décontractée)
 * — jamais le même titre générique répété pour plusieurs variantes d'une
 * même occasion (recette 26/08/2026, section 4). `styleRank` sert aussi à
 * faire varier la clôture de phrase entre les looks d'une même section.
 */
export function describeOutfitVariation(
  variation: ItemOutfitVariation,
  items: Item[],
  pivotId: number,
  styleRank: number,
  groupSize: number,
  /** Écart de formalité de cette variante à la moyenne de sa section — repli de titrage, seulement s'il est réel (cf. styleTitleFor). */
  formalityGap = 0
): OutfitStyleInsight {
  const pivot = items.find((it) => it.id === pivotId);
  const others = items.filter((it) => it.id !== pivotId);
  const title = styleTitleFor(variation.occasion, variation.axis ?? null, items, pivotId, formalityGap);

  // Contraste de formalité (structurant vs décontracté) parmi les pièces
  // vêtement/chaussures, hors pivot — les accessoires/bijoux ne
  // "structurent" ni ne "décontractent" un look au sens courant du terme.
  const clothingLike = others.filter((it) => CLOTHING_CATS.includes(it.cat) || it.cat === "chaussures");
  if (pivot && clothingLike.length >= 2) {
    const withFormality = clothingLike.map((it) => ({ it, f: formalityOf(it) }));
    const maxF = Math.max(...withFormality.map((x) => x.f));
    const minF = Math.min(...withFormality.map((x) => x.f));
    if (maxF - minF >= 2) {
      const structurer = withFormality.find((x) => x.f === maxF)!.it;
      const casual = withFormality.find((x) => x.f === minF)!.it;
      if (structurer.id !== casual.id) {
        // Articles ET verbes accordés (correctif 26/08/2026) : le gabarit
        // portait un article masculin singulier et un verbe au singulier en
        // dur, d'où "le chaussures taupe" puis "les chaussures blanches
        // garde". L'accord suit nounInfoOf, déjà utilisé par agreeColor.
        const artS = definiteArticle(structurer, pieceBase(structurer));
        const verbS = nounInfoOf(structurer).plural ? "structurent" : "structure";
        const verbC = nounInfoOf(casual).plural ? "gardent" : "garde";
        const sentence =
          `${artS.charAt(0).toUpperCase()}${artS.slice(1)}${pieceLabel(structurer)} ${verbS} ` +
          `${definiteArticle(pivot, pieceBase(pivot))}${pieceBase(pivot)}, tandis que ` +
          `${definiteArticle(casual, pieceBase(casual))}${pieceLabel(casual)} ${verbC} le look décontracté.`;
        return { title, sentence };
      }
    }
  }

  // Repli : description par énumération des 1-2 pièces les plus distinctives.
  const picked: Item[] = [];
  for (const cat of DESCRIPTION_PRIORITY) {
    if (picked.length >= 2) break;
    const found = others.find((it) => it.cat === cat);
    if (found) picked.push(found);
  }

  const closers = OCCASION_CLOSERS[variation.occasion] || ["une combinaison bien assortie."];
  const closer = closers[styleRank % closers.length];

  if (!picked.length) {
    return { title, sentence: OCCASION_VARIATION_BASE[variation.occasion] || "Une combinaison bien assortie." };
  }

  // Couleur partagée entre les 2 pièces (correctif 20/08/2026) : évite la
  // répétition "t-shirt blanc et baskets blanches" — mentionnée une seule
  // fois à la fin plutôt qu'après chaque pièce.
  const sameColor =
    picked.length === 2 && picked[0].color && picked[1].color && picked[0].color.toLowerCase() === picked[1].color.toLowerCase();
  const piecesText = sameColor
    ? `${picked.map(pieceBase).join(" et ")} ${agreeColorForGroup(picked[0].color!, picked)}`
    : picked.map(pieceLabel).join(" et ");
  return { title, sentence: `Avec ${piecesText}, ${closer}` };
}

/*
 * VARIATION RÉELLE ENTRE DEUX TENUES (recette du 26/09/2026).
 *
 * « Autre tenue » rendait parfois la même tenue avec un autre bijou : la seule
 * garde était une identité stricte des ids, qu'un accessoire suffit à rompre.
 * Une nouvelle tenue se juge désormais sur ses PIÈCES PRINCIPALES — les
 * vêtements et les chaussures, la même notion que les idées de tenues
 * (getOutfitsForItem, `structuralCats`) : sac, bijou et accessoire n'en font
 * pas partie.
 *
 * La variation est substantielle si le SOCLE change (haut, maille, bas, jupe, robe, combinaison — ce qui fait la silhouette). Depuis
 * le 01/11/2026, changer la veste et les chaussures d'une même robe n'en est plus une (avant : deux pièces principales changées
 * suffisaient). Changer seulement les chaussures, ou ajouter une veste ou un accessoire, n'est pas une nouvelle tenue.
 *
 * Ces fonctions ne composent rien : elles jugent des tenues produites par le
 * moteur, dont toutes les règles (morphologie et style via la capsule, météo,
 * occasion, formalité, R-B*) restent celles de generateOutfit.
 */

/** Catégories des pièces principales d'une tenue. */
export const CATEGORIES_PRINCIPALES: CategoryKey[] = [...CLOTHING_CATS, "chaussures"];
/** Le socle : ce qui fait la silhouette. */
const CATEGORIES_SOCLE: CategoryKey[] = [...TOP_OR_BOTTOM_CATS, ...ONEPIECE_CATS];

/** Ids des pièces principales, triés. Une pièce introuvable dans le pool est ignorée. */
export function piecesPrincipales(ids: number[], pool: Item[], cats: CategoryKey[] = CATEGORIES_PRINCIPALES): number[] {
  return [...new Set(ids)]
    .filter((id) => {
      const it = pool.find((p) => p.id === id);
      return !!it && cats.includes(it.cat);
    })
    .sort((a, b) => a - b);
}

/** Clé d'une tenue réduite à ses pièces principales — deux tenues qui ne diffèrent que par un accessoire ont la même. */
export function clePrincipale(ids: number[], pool: Item[]): string {
  return piecesPrincipales(ids, pool).join(",");
}

/** Le socle seul (haut, maille, bas, robe) : deux tenues de même socle se ressemblent, même avec d'autres chaussures. "" sans socle. */
export function cleSocle(ids: number[], pool: Item[]): string {
  return piecesPrincipales(ids, pool, CATEGORIES_SOCLE).join(",");
}

/** Les socles des tenues déjà vues, relus dans leurs clés principales (23/12/2026). */
export function soclesVus(vues: Iterable<string>, pool: Item[]): Set<string> {
  return new Set([...vues].map((cle) => cleSocle(cle.split(",").map(Number), pool)).filter(Boolean));
}

/**
 * Nombre de pièces principales changées entre deux tenues. Un remplacement
 * compte pour UN changement (une pièce retirée, une autre à sa place), d'où
 * le maximum des deux différences plutôt que leur somme.
 */
export function ecartPrincipal(avant: number[], apres: number[], pool: Item[]): number {
  const a = new Set(piecesPrincipales(avant, pool));
  const b = new Set(piecesPrincipales(apres, pool));
  let retirees = 0;
  let ajoutees = 0;
  a.forEach((id) => !b.has(id) && retirees++);
  b.forEach((id) => !a.has(id) && ajoutees++);
  return Math.max(retirees, ajoutees);
}

/** La nouvelle tenue est-elle réellement une autre tenue que la précédente ? */
export function varieSubstantiellement(avant: number[], apres: number[], pool: Item[]): boolean {
  if (!apres.length) return false;
  if (!piecesPrincipales(avant, pool).length) return true;
  const socleAvant = piecesPrincipales(avant, pool, CATEGORIES_SOCLE).join(",");
  const socleApres = piecesPrincipales(apres, pool, CATEGORIES_SOCLE).join(",");
  // LE SOCLE DOIT CHANGER (01/11/2026, demandé : « tu ne peux pas considérer qu'une autre tenue est la même tenue que précédemment mais
  // avec une veste ou un accessoire en plus »). Avant, deux pièces principales changées suffisaient (veste + chaussures sur la même
  // robe) : une tenue sans socle seulement garde cette règle.
  if (socleAvant) return socleAvant !== socleApres;
  return ecartPrincipal(avant, apres, pool) >= 2;
}

/**
 * Tire jusqu'à `essais` tenues et garde la première qui varie
 * substantiellement de `courante` sans retomber sur une tenue déjà vue ou
 * refusée (`evitees`, clés principales). À défaut, la plus éloignée — jamais
 * rien : l'appelant décide s'il tente autre chose (`substantielle` faux).
 *
 * `comparer` (23/12/2026) : au lieu de la première qui convient, en réunit autant et garde celle qui reprend le moins de pièces
 * principales — une autre robe avec d'autres chaussures plutôt qu'avec les mêmes.
 */
export function choisirVariation<T>(
  tirer: () => T,
  idsDe: (t: T) => number[],
  courante: number[],
  evitees: Set<string>,
  pool: Item[],
  essais = 12,
  comparer = 1
): { choix: T; substantielle: boolean } {
  const quittees = new Set(piecesPrincipales(courante, pool));
  const socles = soclesVus(evitees, pool);
  const retenues: { choix: T; reprises: number }[] = [];
  let meilleur: { choix: T; score: number } | null = null;
  for (let i = 0; i < essais; i++) {
    const t = tirer();
    const ids = idsDe(t);
    const nouvelle = varieSubstantiellement(courante, ids, pool);
    const dejaVue = evitees.has(clePrincipale(ids, pool));
    // Un socle déjà vu avec d'autres chaussures n'est plus une nouvelle tenue (23/12/2026) : seulement à défaut, avant une déjà vue.
    if (nouvelle && !dejaVue && !socles.has(cleSocle(ids, pool))) {
      const reprises = piecesPrincipales(ids, pool).filter((id) => quittees.has(id)).length;
      retenues.push({ choix: t, reprises });
      if (retenues.length >= comparer || reprises === 0) break;
      continue;
    }
    // Préférence : nouvelle > déjà vue mais différente > simple écart.
    const score = (nouvelle ? 1000 : 0) + (dejaVue ? 0 : 100) + ecartPrincipal(courante, ids, pool);
    if (!meilleur || score > meilleur.score) meilleur = { choix: t, score };
  }
  if (retenues.length) return { choix: retenues.reduce((a, b) => (b.reprises < a.reprises ? b : a)).choix, substantielle: true };
  return { choix: (meilleur as { choix: T }).choix, substantielle: false };
}
