// Miroir Deno de src/lib/imagePrompt.ts — dupliqué volontairement : les
// Edge Functions Supabase tournent dans un runtime Deno séparé du bundle
// Next.js et ne peuvent pas importer directement depuis src/lib. Les deux
// fichiers doivent être tenus synchronisés si les dictionnaires évoluent.
//
// Correctif 18/08/2026 (mapping incorrect constaté : un pantalon affichait
// une veste/chemise) : le sujet de l'image ne doit JAMAIS être interprété
// depuis `name` en texte libre. Priorité stricte sous_type > category >
// name (name n'apparaît plus du tout dans le prompt). Composition et
// exclusions spécifiques par catégorie pour empêcher structurellement
// OpenAI de produire un autre type de vêtement, + validation de cohérence
// avant tout appel API (buildImagePrompt.ok).
//
// Évolution 19/08/2026 (image générées visuellement datées) : le "sujet"
// (noun/canonCategory, priorité sous_type > category, jamais name) reste
// l'ancrage structurel inchangé — ce qui change, c'est l'habillage
// stylistique du prompt, construit selon un ordre de priorité strict :
// prompt_image_override > silhouette_mode/details_mode de l'article >
// règle tendances_mode correspondante > caractéristiques standards
// (dictionnaires ci-dessous, comme avant). Une tendance ne peut jamais
// changer la nature du produit — seule la partie "design" du prompt en
// dépend, jamais canonCategory/noun/ok qui restent calculés uniquement
// depuis sous_type/category, indépendamment du niveau de tendance.
// 15/10/2026 (audit des visuels) : le nom fournit désormais les DÉTAILS visibles — motif, aspect, longueur, encolure — par
// detailsDuNom.ts, jamais le sujet : la règle du 18/08 tient pour le type de pièce.
import { opaciteCollants } from "./collants.ts";
import { detailsDuNom } from "./detailsDuNom.ts";

export interface VestiaireRow {
  id: number;
  name: string | null;
  category: string | null;
  sous_type: string | null;
  couleur_dominante: string | null;
  matiere: string | null;
  genre: string | null;
  coupe: string | null;
  niveau_tendance?: string | null;
  silhouette_mode?: string | null;
  details_mode?: string | null;
  prompt_image_override?: string | null;
  /** La longueur des manches saisie (sans, courtes, trois_quarts, longues — migrations 0042 et 0050). */
  manches?: string | null;
  /** La longueur d'une robe, d'une jupe, d'un manteau, d'une veste (courte, midi, longue — migration 0064). */
  longueur?: string | null;
}

/** Une règle de tendances_mode déjà résolue par l'appelant (matching en base, cf. findTrendRule côté Edge Function — cette fonction reste pure/synchrone). */
export interface TrendRule {
  silhouette?: string | null;
  coupes?: string | null;
  matieres?: string | null;
  details?: string | null;
  elements_a_eviter?: string | null;
}

export const CATEGORY_CANON: Record<string, string> = {
  hauts: "haut",
  pulls_gilets: "pull",
  pantalons: "pantalon",
  jeans: "jean",
  jupes: "jupe",
  shorts: "short",
  robes: "robe",
  combinaisons: "combinaison",
  vestes_blazers: "veste",
  manteaux_exterieurs: "manteau",
  chaussures: "chaussures",
  sacs: "sac",
  bijoux: "bijou",
  accessoires: "accessoire",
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
  sac: "sac",
  bijou: "bijou",
  accessoire: "accessoire",
};

/** Les 14 catégories officielles du catalogue, utilisées comme noms de dossier Storage (genre/{dossier}/...). */
export const CATEGORY_FOLDER: Record<string, string> = {
  haut: "hauts",
  pull: "pulls-gilets",
  pantalon: "pantalons",
  jean: "jeans",
  jupe: "jupes",
  short: "shorts",
  robe: "robes",
  combinaison: "combinaisons",
  veste: "vestes-blazers",
  manteau: "manteaux-exterieurs",
  chaussures: "chaussures",
  sac: "sacs",
  bijou: "bijoux",
  accessoire: "accessoires",
};

/**
 * Détecte une teinte claire/blanche (correctif 21/08/2026, signalé : "Pochette
 * de costume" blanche invisible sur fond blanc) — le fond "blanc" par défaut
 * du prompt (repli si la transparence n'est pas honorée par le modèle) rend
 * un produit clair illisible. Basé sur le nom de couleur : VestiaireRow ne
 * porte pas le hex, doit rester identique au miroir app (src/lib/imagePrompt.ts).
 */
function isPaleColor(color: string | null | undefined): boolean {
  return !!color && /blanc|ivoire|écru|crème|nacré/i.test(color);
}

/** Nom du produit en anglais — utilisé UNIQUEMENT comme repli quand sous_type ne correspond à rien de connu (jamais depuis `name`). */
const CATEGORY_EN: Record<string, string> = {
  haut: "top",
  pull: "sweater",
  pantalon: "trousers",
  jean: "jeans",
  jupe: "skirt",
  short: "shorts",
  robe: "dress",
  combinaison: "jumpsuit",
  veste: "jacket",
  manteau: "coat",
  chaussures: "shoes",
  sac: "bag",
  bijou: "jewelry piece",
  accessoire: "accessory",
};

/** Sous-types reconnus comme nom complet du produit (correspondance exacte du sous_type entier). */
const SUBTYPE_EN: Record<string, string> = {
  // Chaussures
  baskets: "sneakers",
  "sneakers rétro": "low-top retro-style sneakers",
  "sneakers chunky": "chunky platform sneakers",
  "sneakers montantes": "high-top sneakers",
  bottines: "ankle boots",
  bottes: "boots",
  escarpins: "pumps",
  sandales: "sandals",
  "sandales à talons": "heeled sandals",
  espadrilles: "espadrille sandals",
  mules: "backless mule shoes",
  "tropéziennes": "strappy flat sandals",
  mocassins: "loafers",
  ballerines: "ballet flats",
  // Les chaussures d'intérieur : un sabot en daim fourré, à boucle et semelle de liège (30/10/2026, modèle choisi par la propriétaire
  // en capture : les chaussons en éponge d'avant faisaient « démodé »). Une forme générique, jamais une marque.
  "chaussures d'intérieur": "suede clog slippers with an adjustable buckle strap, a cozy shearling lining and a cork footbed",
  // Sacs
  "sac à main": "handbag",
  cabas: "tote bag",
  bandoulière: "crossbody bag",
  "sac crossbody": "crossbody bag",
  "sac week-end": "weekender bag",
  "sac porte-documents": "briefcase",
  pochette: "clutch bag",
  "sac à dos": "backpack",
  panier: "woven basket bag",
  // Robes — correspondances exactes prioritaires (correctif 21/08/2026,
  // signalé : erreur de génération) : sans elles, le repli mot-par-mot
  // matchait "chemise"/"polo"/"t-shirt" comme un haut autonome ("shirt",
  // "polo shirt", "t-shirt"), échouant la validation de cohérence de la
  // catégorie "robe" (qui exige "dress" dans le nom du produit).
  "slip dress": "silk slip dress",
  "robe chemise": "shirt dress",
  "robe blazer": "blazer dress",
  "robe polo": "polo dress",
  "robe t-shirt": "t-shirt dress",
  // Bijoux
  collier: "necklace",
  "boucles d'oreilles": "earrings",
  bracelet: "bracelet",
  bague: "ring",
  bagues: "rings",
  montre: "watch",
  // Accessoires
  ceinture: "belt",
  // « Léger, carré » (15/10/2026, audit) : « scarf » seul était dessiné en écharpe de laine à franges (555, 862, 1013).
  foulard: "lightweight square scarf",
  écharpe: "scarf",
  chapeau: "hat",
  casquette: "cap",
  lunettes: "sunglasses",
  collants: "tights",
  "chaussettes hautes": "knee-high socks",
  gourde: "reusable water bottle",
  // Hauts / pulls
  "t-shirt": "t-shirt",
  // « Boutonnée » (15/10/2026, audit) : « shirt » seul était dessiné en t-shirt sans col sur 4 flat lays (534, 670, 715, 737).
  // Le col s'ajoute par DEFAUTS_VISIBLES, sauf col mao ou col ouvert.
  chemise: "button-up shirt",
  chemisier: "blouse",
  surchemise: "overshirt",
  // Pièces réservées à la valise (06/11/2026, src/lib/piecesDeValise.ts) : la phrase entière d'abord, avant les mots seuls.
  "maillot de bain": "one-piece swimsuit",
  "short de bain": "swim shorts",
  "surchemise de plage": "lightweight beach cover-up shirt",
  "chemise de plage": "short-sleeved beach shirt",
  "kimono de plage": "lightweight beach kimono cover-up",
  "chaussures de randonnée": "hiking boots",
  // 07/11/2026 : les nouvelles pièces de la valise (claquettes, robe de plage, veste imperméable).
  claquettes: "slide sandals",
  "robe de plage": "lightweight beach dress",
  "veste imperméable": "lightweight waterproof rain jacket",
  blouse: "blouse",
  débardeur: "tank top",
  body: "bodysuit",
  bodysuit: "bodysuit",
  top: "top",
  polo: "polo shirt",
  sweat: "sweatshirt",
  gilet: "cardigan",
  "gilet sans manches": "sleeveless vest",
  cardigan: "cardigan",
  // Vestes / manteaux
  blazer: "blazer",
  bomber: "bomber jacket",
  // 15/10/2026 (audit) : catalogue à capuche, flat lay en blouson pour la même pièce (726) — la capuche est fixée.
  "coupe-vent": "lightweight hooded zip-up windbreaker jacket",
  "veste en jean": "denim jacket",
  "veste saharienne": "safari jacket",
  trench: "trench coat",
  parka: "parka",
  doudoune: "puffer jacket",
  // « Croisé » (15/10/2026, audit) : la photo catalogue du caban 1028 montrait un manteau droit à un rang.
  caban: "double-breasted pea coat",
  imperméable: "raincoat",
  perfecto: "leather jacket",
  // « Veste effet cuir » (id 953, « Veste courte effet cuir ») : sans entrée, le sujet retombait sur « jacket » et la
  // génération dessinait une veste quelconque (07/10/2026, signalé : mauvais visuel). La matière vient de `matiere`.
  "veste effet cuir": "short waist-length jacket",
  // Bas
  // « Mat » (15/10/2026, audit) : le catalogue du 494 était brillant façon cuir, le flat lay mat ; « matte » seul n'a pas suffi
  // en trois générations, « non-shiny » le redit.
  legging: "matte non-shiny stretch leggings",
  jogging: "jogging pants",
  bermuda: "bermuda shorts",
  // Robes / combinaisons
  combishort: "playsuit",
  salopette: "dungarees",
  // VOCABULAIRE MANQUANT (15/10/2026, audit des visuels du 14/10) : sans entrée, ces sous-types retombaient sur le terme
  // générique de la catégorie — un bonnet ou des gants devenaient « accessory » (dessinés en écharpe, en sac), un hoodie un
  // « sweater » sans capuche, des boots des derbies basses. Les phrases composées passent par la correspondance exacte ou par
  // préfixe (« bottines chelsea noir » → chelsea), avant le mot-par-mot.
  bonnet: "ribbed knit beanie hat",
  "béret": "beret hat",
  bob: "bucket hat",
  "bucket hat": "bucket hat",
  gants: "pair of gloves",
  "boutons de manchette": "pair of cufflinks",
  "ceinture tressée": "braided belt",
  babies: "mary jane shoes",
  sabots: "leather clog shoes",
  slingbacks: "slingback pumps",
  "chaussures bateau": "boat shoes",
  "bottines chelsea": "chelsea ankle boots",
  "desert boots": "suede desert boots",
  "boots lacées": "lace-up ankle boots",
  "boots habillées lacées": "dressy lace-up ankle boots",
  "boots chunky": "chunky lug-sole ankle boots",
  "boots montantes semelle épaisse": "high lace-up boots with a thick chunky sole",
  "boots workwear montantes": "high lace-up work boots",
  "boots doublées": "shearling-lined ankle boots",
  "bottes hautes": "knee-high boots",
  caraco: "camisole top with thin straps",
  "caraco satiné": "satin camisole top with thin straps",
  "crop top": "cropped top",
  "top bandeau": "strapless bandeau top",
  "chemise bowling": "short-sleeved bowling shirt",
  "blouse lavallière": "pussy-bow blouse",
  hoodie: "hooded sweatshirt",
  "veste harrington": "harrington jacket",
  varsity: "varsity jacket",
  "veste matelassée": "quilted jacket",
  kimono: "long kimono jacket",
  "manteau cape": "cape coat",
  "manteau shearling": "shearling coat",
  "manteau croisé": "double-breasted coat",
  parachute: "parachute pants",
  "sac banane": "belt bag",
  "sac baguette": "baguette shoulder bag",
  "sac besace": "messenger bag",
  "robe nuisette": "satin slip dress",
  "robe fourreau": "sheath dress",
  "robe pull": "sweater dress",
  "mini-jupe": "mini skirt",
  // 15/10/2026, seconde passe de l'audit : sujets restés vagues, que la génération interprétait différemment d'une image à l'autre.
  "bague statement": "bold statement cocktail ring",
  "veste en daim": "suede blouson jacket",
  "manteau long": "long coat falling below the knee",
  // Le flat lay du 1002 sortait tressé deux fois sur deux : « lisse, un seul bandeau ».
  "bracelet minimaliste": "minimalist smooth single-band bracelet",
  // VOCABULAIRE SPORT (01/11/2026, signalé : « Brassière technique imprimée » dessinée en blouse à basque, « Veste de training » en
  // blazer). Sans entrée, « Brassière » et « Haut technique » retombaient sur « top » : la génération choisissait un haut habillé.
  // « Top » reste dans le sujet : la validation de cohérence de la catégorie haut l'exige.
  "brassière": "athletic sports bra crop top",
  "brassière de sport": "athletic sports bra crop top",
  "haut technique": "athletic performance top",
  "t-shirt technique": "athletic performance t-shirt",
};

/** Mots-clés de coupe/style repérés DANS sous_type (jamais dans name) — ajoutés comme modificateurs, ne changent jamais le type de produit. */
const MODIFIER_EN: Record<string, string> = {
  fluide: "flowy",
  fluides: "flowy",
  ample: "wide-leg",
  amples: "wide-leg",
  large: "loose",
  larges: "loose",
  droit: "straight-leg",
  droite: "straight",
  slim: "slim-fit",
  skinny: "skinny",
  moulant: "fitted",
  moulante: "fitted",
  oversize: "oversized",
  "plissé": "pleated",
  "plissée": "pleated",
  crayon: "pencil",
  midi: "midi-length",
  mini: "mini",
  long: "long",
  longue: "long",
  court: "short",
  courte: "short",
  "évasé": "flared",
  fendue: "side-slit",
  "drapé": "draped",
  dentelle: "lace",
  maille: "knit",
  "drapée": "draped",
  "cache-cœur": "wrap-front",
  "asymétrique": "asymmetric",
  "structuré": "structured",
  "structurée": "structured",
  "évasée": "flared",
  cargo: "cargo-style",
  bootcut: "bootcut",
  flare: "flared",
  mom: "mom-fit",
  boyfriend: "boyfriend-fit",
  portefeuille: "wrap",
  "croisée": "wrap",
  tailleur: "tailored",
  pinces: "pleated-front",
  bretelles: "with thin straps",
  bustier: "strapless bustier",
  sport: "athletic",
  capuche: "hooded",
  "zippé": "zip-up",
  "zippée": "zip-up",
  plates: "flat",
  plate: "flat",
  plat: "flat",
  talons: "high-heeled",
  talon: "high-heeled",
  "compensées": "wedge",
  "compensée": "wedge",
  "compensés": "wedge",
  "compensé": "wedge",
  transparent: "sheer",
  transparente: "sheer",
  transparents: "sheer",
  transparentes: "sheer",
  "semi-opaque": "semi-opaque",
  "semi-opaques": "semi-opaque",
  opaque: "opaque",
  opaques: "opaque",
  // Motifs/imprimés (correctif 21/08/2026, signalé : blouse "imprimée
  // paisley" générée sans le motif, faute de vocabulaire reconnu).
  paisley: "paisley print",
  fleuri: "floral print",
  fleurie: "floral print",
  floral: "floral print",
  "rayé": "striped",
  "rayée": "striped",
};

/** Cols/encolures reconnus en bigramme (2 mots consécutifs) n'importe où dans sous_type. */
const NECKLINE_EN: Record<string, string> = {
  "col v": "v-neck",
  "col rond": "crew neck",
  "col roulé": "turtleneck",
  "col bateau": "boat neck",
  "col carré": "square neck",
  "col bénitier": "cowl neck",
  "col claudine": "peter pan collar",
  "col chemise": "collared",
  "col cheminée": "funnel neck",
  "robe chemise": "shirt-style",
  "sans manches": "sleeveless",
  "manches courtes": "short-sleeved",
  "manches longues": "long-sleeved",
  "dos nu": "backless",
  "épaules dénudées": "off-the-shoulder",
  "épaules dégagées": "off-the-shoulder",
  "manches ballon": "balloon-sleeve",
  // 15/10/2026 (audit des visuels) : matières d'aspect et cols jusque-là ignorés.
  "velours côtelé": "corduroy",
  "col mao": "mandarin collar",
  "col lavallière": "pussy-bow collar",
  "une épaule": "one-shoulder",
};

const COLOR_EN: Record<string, string> = {
  blanc: "white",
  "blanc cassé": "off-white",
  crème: "cream",
  ivoire: "ivory",
  sable: "sand beige",
  beige: "beige",
  "beige rosé": "dusty pink beige",
  camel: "camel",
  caramel: "caramel",
  terracotta: "terracotta",
  rouille: "rust",
  brique: "brick red",
  chocolat: "chocolate brown",
  marron: "brown",
  moutarde: "mustard yellow",
  kaki: "khaki",
  "vert sauge": "sage green",
  "vert bouteille": "bottle green",
  vert: "green",
  taupe: "taupe",
  "rose poudré": "dusty pink",
  rose: "pink",
  corail: "coral",
  "gris clair": "light grey",
  gris: "grey",
  "gris anthracite": "charcoal grey",
  "bleu ciel": "sky blue",
  denim: "denim blue",
  // Correctif 26/08/2026 : les libellés denim composés de la base
  // ("Denim bleu", "Denim clair", "Denim brut", "Denim gris") ne
  // matchaient que sur `denim` seul en recherche exacte, donc jamais —
  // le repli `item.color.toLowerCase()` injectait du français brut dans
  // le prompt anglais ("women's denim bleu denim shorts"). Traduits par
  // la nuance seule ("blue", pas "blue denim") : MATIERE_EN injecte déjà
  // "denim" juste après, et CATEGORY_EN le répète pour les jeans.
  "denim bleu": "blue",
  "denim clair": "light blue",
  "denim brut": "raw indigo",
  "denim gris": "grey",
  "bleu moyen": "medium blue",
  "bleu brut": "raw indigo blue",
  // Correctif 26/08/2026 (audit des 71 libellés couleur réellement en base) :
  // 35 d'entre eux n'avaient aucune entrée ici et repartaient tels quels
  // dans le prompt anglais via le repli color.toLowerCase() — "écru" en
  // tête, avec 58 références. Les bicolores "X / Y" sont traduits en toutes
  // lettres plutôt que découpés : translate() fait une correspondance
  // exacte sur la chaîne entière, jamais mot à mot.
  "écru": "off-white",
  brun: "brown",
  "bleu clair": "light blue",
  "bleu cobalt": "cobalt blue",
  "bleu marine": "navy blue",
  "gris chiné": "heather grey",
  "kaki clair": "light khaki",
  "camel clair": "light camel",
  "marron foncé": "dark brown",
  "vert forêt": "forest green",
  "vert olive": "olive green",
  "vieux rose": "dusty rose",
  "blanc nacré": "pearl white",
  "beige naturel": "natural beige",
  "beige sable": "sand beige",
  "écaille": "tortoiseshell",
  "argent vieilli": "antique silver",
  "doré vieilli": "antique gold",
  "beige / écru": "beige and off-white",
  "beige / naturel": "natural beige",
  "blanc / ecru": "white and off-white",
  "bordeaux / écru": "burgundy and off-white",
  "camel / écru": "camel and off-white",
  "chocolat / écru": "chocolate brown and off-white",
  "doré / pierre": "gold with stone detail",
  "écru / beige": "off-white and beige",
  "écru / marine": "off-white and navy blue",
  "écru / noir": "off-white and black",
  "kaki / beige": "khaki and beige",
  "naturel / cognac": "natural and cognac",
  "noir / écru": "black and off-white",
  "nude / beige": "nude beige",
  "terracotta / écru": "terracotta and off-white",
  "terre / bois": "earth brown",
  bleu: "blue",
  marine: "navy blue",
  prune: "plum purple",
  violet: "purple",
  bordeaux: "burgundy",
  "rouge cerise": "cherry red",
  "bleu nuit": "midnight blue",
  "beige clair": "light beige",
  rouge: "red",
  jaune: "yellow",
  orange: "orange",
  noir: "black",
  doré: "gold",
  argenté: "silver",
  cuivré: "copper",
  "or rose": "rose gold",
  bronze: "bronze",
  perle: "pearl white",
};

/** Coupe structurée (champ dédié `coupe`, distinct du texte libre de sous_type) — recette 18/08/2026. */
const COUPE_EN: Record<string, string> = {
  "Serré": "fitted",
  "Ajusté": "tailored",
  "Ample": "loose-fitting",
};

/** Toutes les matières (contrairement à la clé visuelle, qui n'en retient qu'une partie pour la déduplication) — décrire fidèlement le tissu aide la génération, même sans dédupliquer dessus. */
const MATIERE_EN: Record<string, string> = {
  coton: "cotton",
  lin: "linen",
  laine: "wool",
  soie: "silk",
  cuir: "leather",
  "cuir / alternative": "faux leather",
  denim: "denim",
  "synthétique": "synthetic fabric",
  // Matières de sport (01/11/2026) : sans elles, rien ne disait au générateur qu'une pièce « Matière technique » est une pièce de sport.
  "matière technique": "technical performance fabric",
  "matière technique stretch": "technical stretch performance fabric",
  "polyester technique": "technical performance polyester",
  "nylon technique": "technical performance nylon",
  "polyester respirant": "breathable performance polyester",
};

/** Composition spécifique par catégorie — empêche structurellement une confusion de type de vêtement (ex. veste générée pour un pantalon). */
const CATEGORY_COMPOSITION: Record<string, string> = {
  pantalon: "Complete pair of trousers, visible from waistband to hem. Both legs clearly visible.",
  jean: "Complete pair of jeans, visible from waistband to hem. Both legs clearly visible.",
  short: "Complete shorts, waistband to hem visible.",
  haut: "Complete top, front view.",
  pull: "Complete sweater, front view.",
  robe: "Complete dress, full length visible, from shoulders to hem.",
  jupe: "Complete skirt, waistband to hem visible.",
  combinaison: "Complete jumpsuit, full length visible.",
  chaussures: "Pair of shoes, both shoes visible.",
  // « Bag » et non « handbag » (15/10/2026) : une banane ou une besace n'est pas un sac à main.
  sac: "Single bag, fully visible.",
  bijou: "Single jewelry item, centered.",
  veste: "Complete jacket, front view.",
  manteau: "Complete coat, front view.",
  accessoire: "Single accessory item, centered.",
};

/**
 * Catégories verticalement hautes (recette 19/08/2026, correctif images
 * coupées) : dans un cadre carré, un vêtement long a besoin d'être réduit
 * davantage pour ne jamais toucher le haut ou le bas du cadre.
 */
const TALL_CATEGORIES = new Set(["robe", "manteau", "combinaison", "pantalon", "jean"]);

/** Exclusions spécifiques par catégorie (garde-fou supplémentaire contre la confusion de type). */
const CATEGORY_EXCLUDE: Record<string, string[]> = {
  pantalon: ["shirt", "jacket", "blazer", "shoes", "dress"],
  jean: ["shirt", "jacket", "blazer", "shoes", "dress"],
  short: ["shirt", "jacket", "shoes"],
  haut: ["jacket", "trousers", "dress", "skirt"],
  pull: ["jacket", "trousers", "dress"],
  robe: ["trousers", "jacket", "shirt"],
  jupe: ["trousers", "shirt", "jacket"],
  combinaison: ["jacket", "shirt", "dress"],
  veste: ["shirt", "trousers", "dress"],
  manteau: ["shirt", "trousers", "dress"],
  chaussures: ["bag", "clothing item"],
  sac: ["shoes", "clothing item"],
  bijou: ["clothing item", "shoes", "bag"],
  accessoire: ["clothing item", "shoes"],
};

/** Mots attendus dans le nom du produit pour chaque catégorie — sert à la validation de cohérence avant l'appel API. */
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  // "cardigan"/"sweater" ajoutés (correctif 21/08/2026, signalé : erreur de
  // génération) : la catégorie "pulls_gilets"/pull n'est jamais utilisée
  // dans les données réelles, les cardigans sont systématiquement stockés
  // en category="hauts" -> canonCategory="haut".
  // « kimono » (06/11/2026) : le kimono de plage, pièce réservée à la valise, est rangé en hauts ; son sujet (« beach kimono
  // cover-up ») ne contenait aucun de ces mots — refusé avant tout appel.
  haut: ["top", "shirt", "blouse", "tank top", "bodysuit", "turtleneck", "polo", "sweatshirt", "cardigan", "sweater", "kimono"],
  // « sleeveless vest » (08/10/2026) : le gilet sans manches est rangé en pulls_gilets, et son sujet (« gilet sans manches »)
  // ne contenait aucun de ces mots — quatre pièces (885, 902, 917, 922) étaient refusées en 422 avant tout appel API.
  pull: ["sweater", "cardigan", "sweatshirt", "sleeveless vest"],
  pantalon: ["trousers", "pants", "leggings"],
  jean: ["jeans"],
  jupe: ["skirt"],
  short: ["shorts"],
  robe: ["dress"],
  // « swimsuit » (06/11/2026) : le maillot une pièce, réservé à la valise, est rangé en combinaisons (neuf pièces refusées).
  combinaison: ["jumpsuit", "playsuit", "dungarees", "swimsuit"],
  // "overshirt" ajouté (correctif 28/08/2026, trouvé pendant l'audit des
  // visuels au sujet faux) : les surchemises sont stockées tantôt en
  // category="hauts", tantôt en "vestes_blazers". Côté haut elles passaient
  // par la sous-chaîne "shirt" ; côté veste, rien ne matchait et la
  // validation refusait de générer l'article (422) — trois pièces du
  // catalogue étaient devenues définitivement non régénérables.
  veste: ["jacket", "blazer", "overshirt"],
  manteau: ["coat", "parka", "puffer jacket", "raincoat"],
  chaussures: ["shoes", "sneakers", "boots", "flats", "sandals", "loafers", "pumps", "slippers"],
  sac: ["bag", "handbag", "tote", "backpack", "clutch"],
  bijou: ["necklace", "earrings", "bracelet", "ring", "watch", "jewelry", "cufflinks"],
  // Mots-clés sac ajoutés (correctif 21/08/2026, signalé : erreur de
  // génération) : la catégorie "sacs" n'est jamais utilisée dans les
  // données réelles, tous les sacs sont stockés en category="accessoires"
  // -> canonCategory="accessoire".
  accessoire: ["belt", "scarf", "hat", "cap", "gloves", "sunglasses", "tights", "socks", "accessory", "bag", "handbag", "tote", "backpack", "clutch", "bottle", "briefcase"],
};

function translate(dict: Record<string, string>, raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  return dict[raw.trim().toLowerCase()];
}

/**
 * Cherche la clé composée (plusieurs mots) la plus longue dont `raw`
 * commence par elle (correctif 21/08/2026) — une entrée exacte comme
 * "robe chemise" ne matchait que si le sous-type était EXACTEMENT ces deux
 * mots, jamais pour un sous-type plus descriptif comme "Robe chemise midi
 * ceinturée", qui retombait alors sur le mot-par-mot et piochait "chemise"
 * isolément ("shirt"), en incohérence avec la catégorie "robe".
 */
function findPrefixMatch(dict: Record<string, string>, raw: string): string | undefined {
  const match = Object.keys(dict)
    .filter((k) => k.includes(" ") && raw.startsWith(k))
    .sort((a, b) => b.length - a.length)[0];
  return match ? dict[match] : undefined;
}

/** Majuscule initiale + point final (sauf ponctuation finale déjà présente) — pour les phrases de style libre (silhouette_mode, tendances_mode, override...). */
function capSentence(s: string): string {
  const t = s.trim();
  if (!t) return t;
  const capped = t[0].toUpperCase() + t.slice(1);
  return /[.!?]$/.test(capped) ? capped : `${capped}.`;
}

/** Éclate un texte libre (souvent saisi en liste séparée par virgules) en une ligne par élément, chacune capitalisée. */
function toLines(text: string): string[] {
  return text
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(capSentence);
}

const NIVEAUX_TENDANCE = new Set(["intemporel", "contemporain", "tendance"]);

function normalizeNiveauTendance(raw: string | null | undefined): "intemporel" | "contemporain" | "tendance" {
  const v = (raw || "").trim().toLowerCase();
  return NIVEAUX_TENDANCE.has(v) ? (v as "intemporel" | "contemporain" | "tendance") : "contemporain";
}

export interface BuiltPrompt {
  prompt: string;
  ok: boolean;
  noun: string;
  canonCategory: string;
}

/**
 * Construit le prompt anglais et valide sa cohérence avec la catégorie —
 * cf. src/lib/imagePrompt.ts pour la version app (source de vérité, à
 * garder synchronisée). `ok: false` signale un sujet incompatible avec la
 * catégorie : l'appelant ne doit JAMAIS appeler l'API de génération dans ce cas.
 *
 * `trend` est déjà résolu par l'appelant (matching en base sur
 * categorie/sous_type/genre/année, cf. findTrendRule côté Edge Function) —
 * cette fonction reste pure/synchrone et ne touche jamais la base.
 *
 * Ordre de priorité pour la partie "design" du prompt (recette 19/08/2026) :
 * 1. row.prompt_image_override, si renseigné (remplace tout le bloc design)
 * 2. row.silhouette_mode / row.details_mode
 * 3. trend.silhouette / trend.details (ignoré si niveau_tendance = intemporel)
 * 4. caractéristiques standards (dictionnaires ci-dessus, comme avant)
 * Le sujet structurel (noun/canonCategory/ok) ne dépend JAMAIS de cet ordre —
 * une tendance ne peut jamais changer la nature du produit.
 */
/**
 * Ce qu'une image montre forcément, et que la génération tirait au hasard quand rien ne le disait (15/10/2026, seconde passe de
 * l'audit des visuels) : la même pièce sortait à manches longues au catalogue et courtes au flat lay, en doudoune longue puis
 * courte. Un détail écrit (sous-type ou nom) l'emporte toujours ; la valeur par défaut ne s'ajoute que s'il n'y en a aucun.
 */
const LONGUEURS = ["long", "short", "midi-length", "maxi-length", "mini", "knee-length", "hip-length"];
const DEFAUTS_VISIBLES: { noun: string; axe: string[]; defaut: string }[] = [
  { noun: "button-up shirt", axe: ["short-sleeved", "long-sleeved", "sleeveless"], defaut: "long-sleeved" },
  { noun: "button-up shirt", axe: ["mandarin collar", "open-collar", "collared"], defaut: "collared" },
  { noun: "puffer jacket", axe: LONGUEURS, defaut: "hip-length" },
  { noun: "trench coat", axe: LONGUEURS, defaut: "knee-length" },
  { noun: "coat", axe: LONGUEURS, defaut: "knee-length" },
];

/** Les valeurs saisies au catalogue (colonnes manches et longueur), en anglais pour le prompt. */
const MANCHES_EN: Record<string, string> = { sans: "sleeveless", courtes: "short-sleeved", trois_quarts: "three-quarter-sleeve", longues: "long-sleeved" };
const LONGUEUR_EN: Record<string, string> = { courte: "short", midi: "midi-length", longue: "maxi-length" };
const AXE_MANCHES = ["sleeveless", "short-sleeved", "long-sleeved", "three-quarter-sleeve", "balloon-sleeve", "puff-sleeve", "cap-sleeve"];

/** Mots qui ne portent pas le détail : « pussy-bow collar » est déjà dit par « pussy-bow blouse ». */
const MOTS_OUTILS = new Set(["with", "collar", "print"]);

/**
 * Les modificateurs dans leur forme finale (15/10/2026) : sans ceux que le sujet dit déjà (« ribbed ribbed knit beanie hat »,
 * « satin satin slip dress » après l'ajout des détails du nom), complétés des défauts visibles, et ceux en « with … » rangés
 * après le sujet (« dress with thin straps », pas « with thin straps dress »).
 */
function affinerModificateurs(modifiers: string[], noun: string): { avant: string[]; apres: string[] } {
  const motsDuSujet = new Set(noun.split(" "));
  const utiles = modifiers.filter((m) => {
    const porteurs = m.split(" ").filter((w) => !MOTS_OUTILS.has(w));
    return !noun.includes(m) && !porteurs.every((w) => motsDuSujet.has(w));
  });
  const defauts = DEFAUTS_VISIBLES.filter((d) => d.noun === noun && !utiles.some((m) => d.axe.includes(m))).map((d) => d.defaut);
  utiles.unshift(...defauts);
  return { avant: utiles.filter((m) => !m.startsWith("with ")), apres: utiles.filter((m) => m.startsWith("with ")) };
}

export function buildImagePrompt(row: VestiaireRow, trend?: TrendRule | null): BuiltPrompt {
  const canonCategory = CATEGORY_CANON[(row.category || "").trim().toLowerCase()] || "accessoire";
  const genreRaw = (row.genre || "").trim().toLowerCase();
  const genreEn = genreRaw === "femme" ? "women's" : genreRaw === "homme" ? "men's" : "unisex";
  const colorRaw = row.couleur_dominante || "";
  const colorEn = translate(COLOR_EN, colorRaw) || (colorRaw ? colorRaw.toLowerCase() : "");
  const matiereEn = translate(MATIERE_EN, row.matiere);

  // Sujet du produit : sous_type > category > (jamais name). Phrase entière
  // reconnue d'abord (garde les entrées composées comme "sac à main"), puis
  // mot par mot si la phrase entière ne matche rien (correctif 19/08/2026 :
  // "sandales plates" ne matchait pas "sandales" en recherche de phrase
  // exacte et retombait à tort sur le terme générique de la catégorie) —
  // jamais interprété librement depuis le nom de la pièce.
  const sousTypeRaw = (row.sous_type || "").trim().toLowerCase();
  const sousTypeTokens = sousTypeRaw.split(/[\s/]+/).filter(Boolean);
  const noun =
    translate(SUBTYPE_EN, sousTypeRaw) ||
    findPrefixMatch(SUBTYPE_EN, sousTypeRaw) ||
    sousTypeTokens.map((w) => SUBTYPE_EN[w]).find((w): w is string => Boolean(w)) ||
    CATEGORY_EN[canonCategory] ||
    "item";

  // Modificateurs de coupe/style : mots-clés repérés dans sous_type (en mot
  // seul ou en bigramme pour les cols/encolures, ex. "col v"), plus le champ
  // structuré `coupe` (Serré/Ajusté/Ample) quand renseigné.
  const sousTypeBigrams = sousTypeTokens.slice(0, -1).map((w, i) => `${w} ${sousTypeTokens[i + 1]}`);
  const modifiers = Array.from(
    new Set(
      [
        ...sousTypeTokens.map((w) => MODIFIER_EN[w]),
        ...sousTypeBigrams.map((b) => NECKLINE_EN[b]),
        row.coupe ? COUPE_EN[row.coupe] : undefined,
        // Les détails VISIBLES écrits seulement dans le nom (motif, aspect, longueur, encolure — 15/10/2026, audit des visuels) :
        // jamais le type de pièce, qui reste celui du sous-type.
        ...detailsDuNom(row.name),
      ].filter((w): w is string => Boolean(w))
    )
  );

  // LES MANCHES ET LA LONGUEUR SAISIES L'EMPORTENT (16/12/2026, signalé : une robe régénérée depuis l'administration restait à
  // manches longues après qu'on les a corrigées). Une valeur saisie remplace celle que le nom ou le défaut visible aurait donnée.
  const manchesSaisies = MANCHES_EN[(row.manches || "").trim()];
  const longueurSaisie = ["robe", "jupe", "manteau", "veste"].includes(canonCategory) ? LONGUEUR_EN[(row.longueur || "").trim()] : undefined;
  const sansAxesSaisis = modifiers.filter(
    (m) => !(manchesSaisies && AXE_MANCHES.includes(m)) && !(longueurSaisie && LONGUEURS.includes(m))
  );
  const modifiersFinaux = [...(manchesSaisies ? [manchesSaisies] : []), ...(longueurSaisie ? [longueurSaisie] : []), ...sansAxesSaisis];
  const { avant, apres } = affinerModificateurs(modifiersFinaux, noun);
  // La matière que le sujet dit déjà n'est pas répétée (« denim denim jacket », 15/10/2026).
  const matiereDite = matiereEn && !noun.includes(matiereEn) ? matiereEn : undefined;
  const productDescription = [genreEn, colorEn, ...avant, matiereDite, noun, ...apres].filter(Boolean).join(" ");

  // Sujet structurel — jamais affecté par override/tendance (garde-fou
  // "un blazer doit rester un blazer" du brief 19/08/2026).
  const ok = (CATEGORY_KEYWORDS[canonCategory] || []).some((kw) => noun.includes(kw));
  // Un maillot une pièce est rangé en combinaisons : sa composition ne doit pas demander « jumpsuit » (06/11/2026).
  const composition = noun.includes("swimsuit")
    ? "Complete one-piece swimsuit, front view, laid flat."
    : CATEGORY_COMPOSITION[canonCategory] || "Single fashion item, fully visible.";
  // Une exclusion ne doit jamais viser le produit demandé : la catégorie
  // "veste" interdit "shirt" pour empêcher qu'une veste soit dessinée en
  // chemise, mais une surchemise ("overshirt") contient ce mot — le prompt
  // aurait demandé l'objet et l'aurait interdit dans la même page. On
  // retire donc toute exclusion contenue dans le nom du produit, plutôt que
  // de traiter le cas surchemise à part : la règle vaut pour tout terme
  // futur qui se trouverait englober un mot exclu.
  const excludeLines = (CATEGORY_EXCLUDE[canonCategory] || [])
    .filter((w) => !noun.includes(w))
    .map((w) => `No ${w}.`);

  const niveauTendance = normalizeNiveauTendance(row.niveau_tendance);
  // intemporel = jamais de micro-tendance : la table tendances_mode n'est
  // jamais consultée pour ce niveau (mais un silhouette_mode/details_mode
  // saisi explicitement par un-e admin sur l'article, lui, reste respecté —
  // ce n'est pas une "micro-tendance" mais une description éditoriale).
  const effectiveTrend = niveauTendance === "intemporel" ? null : trend || null;

  const overrideText = row.prompt_image_override?.trim() || "";
  let designBlock: string;

  if (overrideText) {
    designBlock = overrideText;
  } else {
    const productLine = capSentence([...avant, noun, ...apres].filter(Boolean).join(" ") || noun);
    const silhouetteText = row.silhouette_mode?.trim() || effectiveTrend?.silhouette?.trim() || "";
    const detailsText = row.details_mode?.trim() || effectiveTrend?.details?.trim() || "";

    const blocks: string[] = [`Product:\n${productLine}`];
    if (colorEn) blocks.push(`Color:\n${capSentence(colorEn)}`);
    if (silhouetteText) blocks.push(`Silhouette:\n${capSentence(silhouetteText)}`);
    if (detailsText) blocks.push(`Details:\n${toLines(detailsText).join("\n")}`);

    if (niveauTendance === "intemporel") {
      blocks.push(
        [
          "Timeless design direction:",
          "Sober, refined, and understated design.",
          "Visually durable — not tied to a passing micro-trend.",
          "Versatile and easy to wear across seasons.",
          "Premium quality feel.",
          "Current without being marked by a specific fashion moment.",
        ].join("\n")
      );
    } else {
      const directionLines = [
        "Current fashion direction:",
        "Contemporary fashion aesthetic appropriate to the current year.",
        "The garment must look current and commercially relevant for the contemporary European fashion market.",
        "Use current proportions and construction appropriate to this exact garment category.",
        "Avoid dated cuts, outdated proportions, obsolete detailing and generic old-fashioned styling.",
        "The result should feel like a real ready-to-wear item currently sold by a contemporary premium fashion retailer.",
        "Prioritize a timeless foundation combined with current fashion proportions and refined contemporary detailing.",
      ];
      // "tendance" seulement : va davantage chercher dans tendances_mode (brief 19/08/2026 point 4) —
      // "contemporain" reste aux codes actuels génériques ci-dessus, sans micro-tendance spécifique.
      if (niveauTendance === "tendance" && effectiveTrend?.coupes?.trim()) {
        directionLines.push(`Cut direction: ${capSentence(effectiveTrend.coupes)}`);
      }
      if (niveauTendance === "tendance" && effectiveTrend?.matieres?.trim()) {
        directionLines.push(`Fabric direction: ${capSentence(effectiveTrend.matieres)}`);
      }
      blocks.push(directionLines.join("\n"));
    }

    if (effectiveTrend?.elements_a_eviter?.trim()) {
      blocks.push(`Avoid:\n${toLines(effectiveTrend.elements_a_eviter).join("\n")}`);
    }

    designBlock = blocks.join("\n\n");
  }

  // Template visuel Capsela commun à toutes les générations (brief
  // 19/08/2026 point 6) — composition/excludeLines spécifiques à la
  // catégorie et marge anti-crop des catégories hautes (recette 19/08/2026,
  // correctif images coupées) conservées comme garde-fous structurels
  // existants, insérées au fil du template commun plutôt qu'en doublon.
  const collants = noun === "tights";
  const commonTemplate = [
    "Single fashion item only.",
    "Complete garment or product fully visible.",
    composition,
    "Entire product must remain inside the frame with no cropped part.",
    "Generous empty margin on all four sides.",
    // Les collants (22/12/2026, signalé : pieds et taille coupés sur l'accueil), rangés en accessoires, sont aussi longs qu'un pantalon.
    ...(TALL_CATEGORIES.has(canonCategory) || collants
      ? [
          "This is a visually tall/long garment: scale it down further than usual so the very top and the very bottom both sit well within the frame, with clear empty space above and below — never let the top or bottom edge touch or extend past the image border.",
        ]
      : []),
    ...(collants ? ["The whole waistband and both complete feet, toes included, are visible.", opaciteCollants(row.name)] : []),
    "Perfectly centered.",
    "Front view or very slight three-quarter view.",
    "No person.",
    "No model.",
    "No mannequin.",
    "No visible body.",
    "No body parts.",
    "No hanger.",
    "No furniture.",
    "No props.",
    "No text.",
    "No logo.",
    "No brand.",
    "No additional clothing unless structurally part of the product.",
    ...excludeLines,
    "Clean isolated product presentation.",
    "Realistic premium material texture.",
    "Natural construction and folds.",
    "Soft diffused studio lighting.",
    "Very soft subtle shadow.",
    ...(isPaleColor(row.couleur_dominante)
      ? [
          "This product is white or very pale colored: never use a white or transparent background — use a soft contrasting light grey studio background instead, so the product edges stay clearly visible.",
        ]
      : ["Transparent background if supported.", "Otherwise use a clean uniform neutral or white background."]),
    "Photorealistic.",
    "High detail.",
    "Sharp clean product edges.",
    "Designed to remain immediately recognizable when displayed as a small mobile ecommerce thumbnail in the Capsela application.",
  ].join("\n");

  const prompt = [`Premium ecommerce cutout product image of ${productDescription}.`, "", designBlock, "", commonTemplate].join("\n");

  return { prompt, ok, noun, canonCategory };
}
