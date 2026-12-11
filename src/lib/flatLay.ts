import type { CategoryKey } from "./types";
import { CORRECTIONS_PIECES, ECHELLES_PIECES, GABARITS_TEMPLATES, REGLAGES_TEMPLATES, type TemplateFlatLay } from "./flatLayTemplates";

/**
 * LE FLAT LAY ÉDITORIAL (08/10/2026, brief « Optimisation du hero Tenue du jour ») — la composition des pièces d'un look,
 * pure et déterministe : mêmes pièces + même graine = même planche, à chaque rendu. La graine (l'identité du look) ne fait
 * varier que ce que le brief autorise, dans des plages bornées : le gabarit (ou son miroir), la taille, l'inclinaison et un
 * léger décalage de chaque pièce. Jamais de grille, jamais deux looks identiques.
 *
 * ESPACE : la zone fait 100 de large sur `hauteurZone` de haut (100 = la largeur de la zone). Toutes les tailles sont des
 * parts de LARGEUR DE ZONE, mesurées sur la partie visible de la pièce (les marges transparentes du catalogue sont retirées
 * à l'affichage, cf. catalogMarges.ts).
 *
 * Les tailles et positions viennent des gabarits de CONTEXTES (hero-home : la maquette validée du 08/10/2026 ; look-detail : l'écran
 * Tenue du jour), pas de plages libres. Un seul moteur : le contexte ne change que ses paramètres.
 */
/** Où la planche s'affiche : chaque contexte a sa zone, sa marge et son gabarit (cf. CONTEXTES). */
export type ContexteFlatLay = "hero-home" | "look-detail" | "capsule" | "dressing" | "packing";

/**
 * `couche` (calibrage du 08/10/2026, « regroupement stylistique ») : la seconde pièce du haut d'une tenue — un t-shirt sous un
 * pull, une chemise sous un blazer, un débardeur sous un cardigan. Elle se pose contre la pièce qu'elle double, jamais ailleurs.
 */
export type RoleFlatLay = "hero" | "secondaire" | "couche" | "bas" | "chaussures" | "sac" | "accessoire";

export interface PieceFlatLay {
  id: number;
  cat: CategoryKey;
  /** Largeur / hauteur de la partie visible de l'image (1 si inconnue) — celle de l'objectBounds, ou son repli. */
  ratio: number;
  /** Facultatifs (08/10/2026) : le catalogue actuel ne les porte pas, des valeurs par défaut s'appliquent. */
  /** Multiplie la taille calculée (défaut 1). */
  visualScale?: number;
  /** Inclinaison préférée, en degrés, bornée par la plage du rôle (défaut : celle du gabarit). */
  preferredRotation?: number;
  /** false : la pièce n'entre pas dans un flat lay (défaut true). */
  flatLayCompatible?: boolean;
  /** Sous-type d'un accessoire (« Collants »…), quand le catalogue le porte. */
  accessoireType?: string;
  /**
   * true : le visuel de la pièce est une photo brute (non détourée) de l'utilisatrice — un rectangle avec son fond, parfois une personne
   * qui porte la pièce. Le moteur ne sait pas le dire : il le sait seulement par le type d'image (resolveItemImage → « photo »).
   * Sur un contexte qui limite le nombre de pièces (hero-home), ces pièces passent après celles dont le visuel est un produit isolé.
   */
  photoBrute?: boolean;
  /**
   * true : un haut qu'on VOIT sous un pull — une chemise ou un chemisier, col et poignets dépassent (11/12/2026, « il faut afficher
   * la chemise dans la composition », capture d'une Tenue du jour pull + chemise blanche + pantalon). Il reste posé même en couche ;
   * un t-shirt sous un pull garde la règle du 05/11/2026 (hors planche).
   */
  coucheVisible?: boolean;
}

/** Une chemise ou un chemisier, au sous-type ou au nom : la couche de haut qui se voit sous un pull (cf. PieceFlatLay.coucheVisible). */
export function estCoucheVisible(it: { subtype?: string; name?: string }): boolean {
  return /chemis/i.test(it.subtype ?? "") || /^\s*chemis/i.test(it.name ?? "");
}

export interface PlacementFlatLay {
  id: number;
  cat: CategoryKey;
  role: RoleFlatLay;
  /** L'échelle visuelle appliquée à cause de la catégorie (cf. PART_VISUELLE) — 1 pour la pièce de référence du rôle. */
  visualScale: number;
  /** Centre de la pièce, en unités de la zone (100 de large). */
  x: number;
  y: number;
  /** Largeur et hauteur de la partie visible, en unités de la zone. */
  l: number;
  h: number;
  /** Degrés. */
  angle: number;
  z: number;
  /** Une couche porte l'id de la pièce qu'elle double (elle forme un groupe avec elle). */
  groupeAvec?: number;
}

const ROBES: CategoryKey[] = ["robe", "combinaison"];
const DESSUS: CategoryKey[] = ["manteau", "veste"];
const BAS: CategoryKey[] = ["pantalon", "jean", "jupe", "short"];
const HAUTS: CategoryKey[] = ["haut", "pull"];

/**
 * La pièce héro : robe, puis manteau, veste / blazer, ensemble (combinaison), pantalon / jupe, top — l'ordre du brief.
 * Une robe et une combinaison comptent pour une robe (l'ensemble d'une pièce).
 */
/**
 * LES COLLANTS DÉPLIÉS À PLAT (16/11/2026, brief « Présentation des collants ») : leur visuel posé, régénéré (heroPrompt.ts) puis validé,
 * remplace la photo du catalogue (catalogImages.ts) quand cet interrupteur est allumé. Dans le flat lay, ils restent posés en hauteur,
 * comme un bas — la forme d'un collant déplié. Éteint : la photo du catalogue, comme avant.
 */
export const COLLANTS_PLIES = false;

export function attribuerRoles<T extends { id: number; cat: CategoryKey }>(pieces: T[]): { piece: T; role: RoleFlatLay }[] {
  const reste = [...pieces];
  const prendre = (cats: CategoryKey[]) => {
    const i = reste.findIndex((p) => cats.includes(p.cat));
    return i < 0 ? undefined : reste.splice(i, 1)[0];
  };
  const robe = prendre(ROBES);
  const manteau = robe ? undefined : prendre(["manteau"]);
  const veste = robe || manteau ? undefined : prendre(["veste"]);
  const bas = robe ? undefined : prendre(BAS);
  // Le haut du second plan est la couche EXTÉRIEURE : un pull ou un cardigan avant un t-shirt, qui devient sa couche.
  const haut = robe ? undefined : (prendre(["pull"]) ?? prendre(["haut"]));
  const dessusRestant = prendre(DESSUS);
  const hero = robe ?? manteau ?? veste ?? bas ?? haut ?? dessusRestant;
  const sortie: { piece: T; role: RoleFlatLay }[] = [];
  if (!hero) return sortie;
  sortie.push({ piece: hero, role: "hero" });
  // Le second plan : le haut sous une veste ou un manteau, la surcouche d'une robe, sinon le haut d'un bas héro.
  const second = [haut, dessusRestant, veste, manteau].find((p) => p && p !== hero);
  if (second) sortie.push({ piece: second, role: "secondaire" });
  if (bas && bas !== hero) sortie.push({ piece: bas, role: "bas" });
  const chaussures = prendre(["chaussures"]);
  if (chaussures) sortie.push({ piece: chaussures, role: "chaussures" });
  const sac = prendre(["sac"]);
  if (sac) sortie.push({ piece: sac, role: "sac" });
  // Un second haut (t-shirt, chemise, débardeur) est la COUCHE du premier : il se pose contre lui. Une seule couche ; sous une robe,
  // un haut de plus reste un surnombre.
  if (!robe) {
    const couche = reste.find((p) => HAUTS.includes(p.cat));
    if (couche) sortie.push({ piece: couche, role: "couche" });
    // Une seconde veste ou un second manteau (09/10/2026, « la veste oversize est trop petite » : un manteau héro, un bomber en
    // surnombre) n'est pas un accessoire : posé comme tel, dans un coin de 16 unités, il rapetissait. Il prend la place de la couche
    // quand le haut n'en a pas — une pièce qu'on enfile par-dessus le haut, posée contre lui.
    else {
      const dejaPose = new Set(sortie.map((x) => x.piece));
      const dessusEnPlus = [dessusRestant, ...reste.filter((p) => DESSUS.includes(p.cat))].find((p) => p && !dejaPose.has(p));
      if (dessusEnPlus) sortie.push({ piece: dessusEnPlus, role: "couche" });
    }
  }
  // Tout le reste — bijoux, accessoires, pièces en surnombre (une seconde veste, un second bas…) — se pose en accessoire.
  const casees = new Set(sortie.map((x) => x.piece));
  for (const p of pieces) if (!casees.has(p)) sortie.push({ piece: p, role: "accessoire" });
  return sortie;
}

/**
 * LA TAILLE VISUELLE PAR CATÉGORIE (08/10/2026, « standard image flat lay ») : la part d'un canevas carré que doit occuper chaque
 * type de pièce pour que toutes semblent photographiées ensemble — milieu des plages du standard (T-shirt, chemise, pull
 * 75–80 ; blazer, veste 80–85 ; manteau, robe 85–90 ; pantalon 80–90 ; jupe 70–80 ; short 65–75 ; sac, chaussures 65–75 ;
 * accessoire 50–75). Le moteur ne dépend pas du canevas des fichiers : il lit la boîte RÉELLE de l'objet (objectBounds) et
 * en déduit sa taille ; ce tableau ne sert qu'à RAPPORTER la taille d'une pièce à celle de la pièce de référence de son rôle
 * (visualScale) — une jupe en bas est un peu plus petite qu'un pantalon, un manteau un peu plus grand qu'un blazer.
 */
export const PART_VISUELLE: Record<CategoryKey, number> = {
  haut: 77.5,
  pull: 77.5,
  veste: 82.5,
  manteau: 87.5,
  robe: 87.5,
  combinaison: 87.5,
  pantalon: 85,
  jean: 85,
  jupe: 75,
  short: 70,
  sac: 70,
  chaussures: 70,
  bijou: 62.5,
  accessoire: 62.5,
};
/**
 * LES PROPORTIONS ENTRE PIÈCES (04/11/2026, demandé sur une planche de référence : « sur ce hero les proportions des pièces sont bonnes,
 * inspire-t'en » ; arbitré : les tailles seulement, la mise en page reste). Chaque pièce prend une taille RAPPORTÉE AU BAS — la hauteur
 * d'un vêtement, le plus grand côté des chaussures, du sac — au lieu d'une largeur réglée rôle par rôle : le jean n'écrase plus le haut,
 * le sac n'est plus un détail. Mesuré sur la référence (jean = 1) : haut 0,86, veste 1,0, sac 0,75, chaussures 0,47. Avant (même
 * exécution, mêmes tenues, levier `proportions: false`) : haut 0,46–0,60, veste 0,62, sac 0,34–0,37, chaussures 0,31–0,37.
 * Les catégories absentes de la référence (manteau, jupe, short, robe) sont posées d'après leur longueur réelle face au jean : ARBITRAGE
 * ÉDITORIAL, à revoir en rendu. Les accessoires gardent leurs places fixes et leur taille (02/11/2026).
 */
export const PROPORTION_PIECE: Partial<Record<CategoryKey, number>> = {
  // Révisées le 05/11/2026 sur cinq planches de référence de plus (« inspire-toi de ces proportions ; la robe est trop petite ; améliore les
  // proportions partout »), mesurées pièce par pièce, pantalon = 1 : haut 0,69–0,87, blazer 0,72, manteau 0,99, sac 0,52–0,75,
  // chaussures 0,37–0,91 (0,65 en moyenne), montre 0,85. Retenu : le milieu des plages, le sac au bas de la sienne (« trop massif », 04/11).
  haut: 0.8,
  pull: 0.8,
  veste: 0.75,
  manteau: 1,
  pantalon: 1,
  jean: 1,
  jupe: 0.75,
  short: 0.6,
  // La robe occupe toute sa colonne, comme le haut et le bas réunis (« la robe dans Capsela est trop petite », 05/11/2026).
  robe: 1.65,
  combinaison: 1.65,
  // Ramenés le 05/11/2026 (« le sac, les chaussures et les vêtements doivent conserver une échelle visuelle crédible ») : 0,62 et 0,6
  // donnaient des baskets presque aussi hautes qu'un t-shirt. Entre la taille réelle (0,3 environ) et les planches de référence.
  chaussures: 0.52,
  sac: 0.55,
  accessoire: 0.5,
  bijou: 0.45,
};
/** Le nombre d'accessoires posés dans une planche en colonnes, sur tous les heros (05/11/2026). */
const ACCESSOIRES_EN_GRILLE = 2;
/**
 * LA COMPOSITION PAR RECETTE (17/11/2026, brief « Refonte du moteur de composition visuelle des tenues — Editorial Flat Lay ») : la planche
 * se compose d'après la NATURE des pièces, et non plus seulement leur nombre. Trois groupes, trois places :
 *   · les pièces principales, à gauche, à leur taille : la robe seule, ou le haut au-dessus du bas ;
 *   · les pièces moyennes, au centre : la veste de la tenue (jamais le manteau de « Pour l'extérieur », retiré avant la planche par
 *     separerCoucheExterieure), puis les chaussures — ou, sans veste, le sac au-dessus des chaussures ;
 *   · les petites pièces, à droite : le sac quand la veste a pris sa place, les collants, la ceinture, les bijoux, chacune à SA taille
 *     (une ceinture plus petite qu'un sac, un bijou plus petit qu'une ceinture).
 * Aucune colonne n'est plus haute que les pièces principales : une colonne trop haute rétrécit ses seules pièces (au plus de 45 %), les
 * pièces principales gardent la leur. Deux colonnes qui tiennent ensemble sous la hauteur principale n'en font qu'une. Les images restent
 * des visuels indépendants, posés côte à côte, sans chevauchement ni superposition. Trois accessoires au plus, au lieu de deux.
 * Levier de mesure : `recettes: false` reproduit la règle d'avant (dont « la robe domine » du 16/11/2026). EN PRODUCTION depuis le
 * 17/11/2026, validé par la propriétaire sur l'avant / après de scripts/flatlay-recettes.audit.ts (six tenues du brief, images réelles).
 */
export const RECETTES_EN_PRODUCTION = true;
const ACCESSOIRES_EN_RECETTE = 3;
/**
 * LES PIÈCES SE RAPPROCHENT ET GRANDISSENT (17/11/2026, demandé à l'accueil, avec une planche réglée à la main dans le navigateur — robe à
 * 55 % de la largeur, veste à 50 %, sac et bottines à 30 %, collants à 15 %, les pièces qui se recouvrent un peu : « les pièces sont bien
 * trop petites […] là c'est trop timide »). Deux réglages, mesurés sur la tenue de la capture (scripts/flatlay-recettes.audit.ts) :
 *   · les colonnes se recouvrent d'une part de la plus étroite des deux : la planche est moins large, donc tout est plus grand ;
 *   · les colonnes de côté peuvent dépasser un peu la hauteur des pièces principales : sac, chaussures et collants rétrécissent moins.
 * Avant (même exécution, `chevauchement: 0, hauteurCotes: 1`) : la règle côte à côte du 17/11/2026.
 */
const CHEVAUCHEMENT_RECETTE = 0.3;
const HAUTEUR_COTES_RECETTE = 1.2;
/**
 * Les tailles propres à la recette (17/11/2026, demandé sur l'avant / après : « agrandis un peu la jupe, il faut que la jupe représente la
 * même largeur que le pantalon ») : la jupe passe de 0,75 à 0,92 du pantalon, pour peser dans sa tenue autant que le pantalon dans la sienne.
 */
// Le sac de 0,55 à 0,62 (« agrandir légèrement le sac », même jour). Le haut de 0,8 à 0,72 (« le haut est trop grand vs le bas, il faut
// que ce soit plus harmonieux », même jour, capture d'un haut et d'une jupe) : le haut ne pèse plus plus que le bas qu'il surmonte.
const PROPORTION_RECETTE: Partial<Record<CategoryKey, number>> = { jupe: 0.92, sac: 0.62, haut: 0.72, pull: 0.72 };
/**
 * Les chaussures sous la veste, plus grandes : 0,75 du pantalon au lieu de 0,52 (17/11/2026, « agrandis les chaussures comme sur ma
 * version » : environ 30 % de la largeur de la planche). Seulement sous une veste (arbitré le même jour) : appliquées à toutes les tenues,
 * des ballerines ou des mules devenaient presque aussi larges que le haut d'une tenue haut et bas.
 */
const CHAUSSURES_SOUS_VESTE = 0.75;
/** La taille d'une petite pièce face à sa proportion habituelle, dans une recette : la ceinture et les bijoux se lisent plus petits que le sac. */
const PETITE_PIECE: Partial<Record<CategoryKey, number>> = { accessoire: 0.85, bijou: 0.8 };
/** Des collants, en hauteur (une pièce longue, posée à plat comme un bas), pantalon = 1. */
const PROPORTION_COLLANTS = 0.85;
/** Les collants d'une recette (17/11/2026, demandé sur l'avant / après : « il faut agrandir les collants », essayés à 1,25 puis 1,6, puis
 * « pour les collants reprends la taille du avant ») : 1,05 du pantalon. */
const PROPORTION_COLLANTS_RECETTE = 1.05;
/** Les catégories dont la proportion vaut pour le PLUS GRAND CÔTÉ (un objet posé), et non pour la hauteur (un vêtement). */
const PROPORTION_PAR_COTE: CategoryKey[] = ["chaussures", "sac", "accessoire", "bijou"];
/** La hauteur du bas, en part de la hauteur de la zone, avant l'ajustement à la zone : l'unité des proportions. */
const UNITE_PROPORTIONS = 0.6;

/** La part visuelle de la pièce de référence de chaque rôle (celle sur laquelle les largeurs de REF ont été réglées). */
const PART_REF: Record<RoleFlatLay, number> = { hero: 82.5, secondaire: 77.5, couche: 77.5, bas: 85, chaussures: 70, sac: 70, accessoire: 62.5 };

/** L'échelle visuelle d'une pièce dans son rôle : bornée, pour qu'une catégorie rare ne déséquilibre jamais la planche. */
export function echelleVisuelle(role: RoleFlatLay, cat: CategoryKey): number {
  return Math.min(1.12, Math.max(0.82, (PART_VISUELLE[cat] ?? PART_REF[role]) / PART_REF[role]));
}

/**
 * LES CONTEXTES (08/10/2026, « système flat lay ») : une MÊME image de pièce sert partout ; seul le moteur s'adapte — taille,
 * position, rotation, profondeur, composition — au contexte. `hauteur` est celle de la zone en unités de largeur (100).
 *
 *   hero-home    ≈ 180 × 250 px sur 390 px : compact, plutôt horizontal ; la maquette validée (REF), angles de la maquette.
 *   look-detail  ≈ 300 × 390 px : la tenue au centre de l'écran Tenue du jour ; la pièce héro bien plus grande ; angles du
 *                brief (héro ±4°, second plan ±5°, chaussures ±8°, sac ±6°, accessoires ±10°). Une robe est centrée,
 *                sac et chaussures dessous.
 *   capsule, dressing, packing : carte carrée, gabarit du hero de l'accueil ; branchés au moteur sans écran concerné pour
 *                l'instant (le périmètre de cette tâche est la présentation, pas ces écrans).
 */
export interface Ref {
  x: number;
  y: number;
  l: number;
  angle: number;
  /** false : l'emplacement n'est pas rapproché du centre par le `resserrement` du contexte (essai d'un accessoire). */
  resserre?: boolean;
}
interface ConfigContexte {
  hauteur: number;
  marge: number;
  /** Réserve en haut de la zone (unités de zone), défaut = `marge` : l'écran y pose du texte par-dessus (badges de la Tenue du jour). */
  margeHaute?: number;
  /** Combien d'accessoires au plus, quand la tenue compte moins de 6 pièces / 6 et plus. */
  maxAccessoires: [number, number];
  /** Écart maximal (unités de zone) entre un accessoire et la pièce la plus proche : au-delà il est isolé. */
  ecartAccessoireMax: number;
  refs: Record<RoleFlatLay, Ref>;
  /** Gabarit d'une robe ou d'une combinaison héro (sinon `refs`). */
  refsRobe?: Partial<Record<RoleFlatLay, Ref>>;
  /** Gabarit d'une veste ou d'un manteau héro (sinon `refs`) — hero-home : la composition ciblée du 08/10/2026. */
  refsDessus?: Partial<Record<RoleFlatLay, Ref>>;
  /** true : la couche (t-shirt sous un pull…) reste dans la tenue mais n'est pas posée dans cette planche (hero-home). */
  masquerCouche?: boolean;
  /** Sous-types d'accessoire qui restent dans la tenue mais ne sont pas posées dans cette planche (hero-home : les collants, dont le visuel à plat ne se lit pas — 08/10/2026). */
  accessoiresMasques?: string[];
  /** true : jamais de planche en miroir (hero-home : « haut en haut à gauche, pantalon à droite » est une règle, pas un tirage). */
  sansMiroir?: boolean;
  /** Multiplie la largeur des pièces d'une catégorie dans ce contexte (hero-home : le haut et la veste +20 %, 10/10/2026). */
  echellesCategorie?: Partial<Record<CategoryKey, number>>;
  /** Au plus ce nombre de pièces dans la planche (hero-home : 4, « 3 à 4 pièces bien lisibles ») ; les autres restent dans la tenue, jamais dans la planche. */
  maxPieces?: number;
  /** Combien l'ajustement à la zone peut AGRANDIR la composition (défaut 1,1) : un contexte compact la laisse remplir sa zone. */
  agrandissementMax?: number;
  /**
   * Rapproche les emplacements du gabarit du centre de la zone (1 = le gabarit tel quel, 0,8 = 20 % plus près) avant les collisions et
   * l'ajustement à la zone : la composition, plus serrée, est ensuite agrandie pour remplir la zone — les pièces y gagnent leur taille.
   */
  resserrement?: number;
  /** Hauteur maximale d'un bas (pantalon, jean, jupe, short), en part de la hauteur de la zone (sinon 0,78, la règle de toutes les pièces). */
  hauteurBasMax?: number;
  /** Largeur maximale de la pièce héro dans ce contexte (sinon LARGEUR_HERO_MAX). */
  largeurHeroMax?: number;
  /** Seuils de chevauchement propres au contexte (sinon CHEVAUCHEMENT_MAX / MASQUE_MAX). */
  chevauchementMax?: number;
  masqueMax?: number;
  /**
   * Emplacements qui remplacent les autres quand la tenue n'a PAS de sac (14/10/2026, « le pantalon doit prendre plus de hauteur ») : la
   * place du sac libérée, les chaussures quittent le dessous du bas pour se poser à côté — le bas peut alors prendre toute la hauteur.
   */
  refsSansSac?: Partial<Record<RoleFlatLay, Ref>>;
  /** Gabarit d'un bas héro AVEC une couche (pull + t-shirt à gauche, bas à droite, chaussures dessous, sac contre le bas). */
  refsGroupe?: Partial<Record<RoleFlatLay, Ref>>;
  slotsAccessoires: Ref[];
  /**
   * LES ACCESSOIRES À UNE PLACE FIXE (02/11/2026, demandé : « que les accessoires soient au même emplacement » dans tous les hero) : des
   * emplacements dans la zone FINALE, essayés dans cet ordre ; l'accessoire prend le premier qui ne gêne aucune pièce, et non plus celui
   * qui le colle au plus près de la composition (mesuré : 9 à 14 places différentes sur 32 planches de la Tenue du jour). `x` en unités de
   * largeur (0 à 100), `y` en part de la hauteur de la zone (0 à 1). Absents : l'ancienne règle.
   */
  placesAccessoires?: { x: number; y: number; l: number }[];
}

const REF_HOME: Record<RoleFlatLay, Ref> = {
  hero: { x: 70, y: 33, l: 58, angle: 4 },
  secondaire: { x: 27, y: 27, l: 49, angle: -5 },
  bas: { x: 50, y: 62, l: 42, angle: -5 },
  chaussures: { x: 80, y: 82, l: 36, angle: -8 },
  sac: { x: 17, y: 71, l: 33, angle: -2 },
  // La couche se pose contre sa pièce (cf. composerFlatLay) : seule son inclinaison compte ici.
  couche: { x: 0, y: 0, l: 0, angle: -3 },
  accessoire: { x: 8, y: 8, l: 16, angle: 10 },
};
const SLOTS_HOME: Ref[] = [
  { x: 8, y: 10, l: 17, angle: 10 },
  { x: 52, y: 92, l: 18, angle: -8 },
  { x: 92, y: 52, l: 15, angle: 9 },
];

/**
 * LA COMPOSITION DE L'ACCUEIL, REPRISE LE 09/10/2026 (brief « Optimisation du flat lay sur la homepage »). Elle remplace celle du 08/10 :
 * 3 à 4 pièces lisibles au lieu de 5 serrées, des chevauchements faibles (≤ 18 %) au lieu de 60 %, aucun bas devant la moitié d'une veste.
 * Positions en parts de la zone de 100 × 112 unités (centre de la pièce), `y` converti comme plus haut :
 *
 *   haut + bas + sac + chaussures   haut en haut à gauche, bas au centre droit, sac en bas à gauche, chaussures en bas à droite (le brief) ;
 *   veste / manteau + haut + bas    le haut à gauche, la veste à droite, le bas au centre sous les deux, chaussures en bas à droite ;
 *   robe                            la robe à droite, la surcouche en haut à gauche, le sac dessous, les chaussures en bas.
 *
 * Seed-miroir : un bas héro peut être posé en miroir (déterministe, tiré de la graine du look) ; une veste ou un manteau héro, jamais.
 */
const yH = (y112: number) => +(y112 - 6).toFixed(1);
const HOME_BAS: Partial<Record<RoleFlatLay, Ref>> = {
  hero: { x: 71, y: yH(50), l: 38, angle: 3 },
  secondaire: { x: 27, y: yH(27), l: 44, angle: -4 },
  chaussures: { x: 72, y: yH(100), l: 34, angle: -6 },
  sac: { x: 24, y: yH(74), l: 30, angle: -3 },
};
const HOME_DESSUS: Partial<Record<RoleFlatLay, Ref>> = {
  // Le haut et la veste côte à côte (ils se portent ensemble, 09/10/2026), le bas dessous, plus bas et plus étroit : il ne couvre ni l'un ni l'autre.
  secondaire: { x: 30, y: yH(25), l: 42, angle: -3 },
  hero: { x: 69, y: yH(27), l: 40, angle: 3 },
  bas: { x: 46, y: yH(74), l: 33, angle: -3 },
  chaussures: { x: 78, y: yH(99), l: 30, angle: -6 },
  sac: { x: 20, y: yH(90), l: 28, angle: -4 },
};
const HOME_ROBE: Partial<Record<RoleFlatLay, Ref>> = {
  hero: { x: 67, y: yH(48), l: 40, angle: 3 },
  secondaire: { x: 27, y: yH(28), l: 40, angle: -3 },
  sac: { x: 24, y: yH(64), l: 28, angle: -3 },
  chaussures: { x: 72, y: yH(98), l: 34, angle: -6 },
};

export const CONTEXTES: Record<ContexteFlatLay, ConfigContexte> = {
  "hero-home": {
    hauteur: 112,
    // « Dans le flat lay de la homepage c'est encore vraiment petit » (08/10/2026) : la marge passe de 7,4 unités (12 px minimum) à 3
    // (environ 6 px), la planche peut s'agrandir de 30 % au lieu de 10, et l'écran étire la zone dans le remplissage de la card
    // (HomeScreen). Les pièces restent à 10 px au moins du bord de la card.
    marge: 3,
    agrandissementMax: 1.3,
    // « Le flat lay est encore trop timide » (14/10/2026) : les emplacements rapprochés de 30 % et un chevauchement toléré de 30 % au lieu de
    // 18 % (mesuré sur la boîte de la pièce, qui laisse du vide autour de la silhouette) — la composition, plus serrée, est agrandie
    // pour remplir la zone. Mesure (tmp, 6 tenues × 4 graines) : les pièces couvrent 75 % de la zone au lieu de 61 % ; le resserrement
    // seul en donne 69 %, la tolérance seule 62 % — les deux se débloquent l'une l'autre. DÉMONTRÉ sur ces tenues-types.
    resserrement: 0.7,
    chevauchementMax: 0.3,
    masqueMax: 0.3,
    // 4 pièces au plus (09/10/2026) : le haut, le bas ou la robe, les chaussures et le sac se lisent ; un accessoire seulement s'il reste de la place.
    maxPieces: 4,
    // « Augmente le haut de 20 % et la veste de 20 % aussi » (10/10/2026) : sur l'accueil, les hauts (t-shirt, chemise, pull) et les vestes
    // se lisent mieux plus grands ; le manteau, autre pièce du dessus, suit la veste. Les autres contextes ne changent pas.
    // Le bas +20 % et jusqu'à 92 % de la hauteur de la zone, les chaussures à côté du bas quand il n'y a pas de sac (14/10/2026, « le
    // pantalon doit prendre plus de hauteur ») : le bas passe de 64 à 77 % de la hauteur de la zone (tmp, 5 tenues × 4 graines, même
    // exécution ; l'échelle seule : 67 %, plafonnée par les chaussures posées dessous). Avec un sac, la colonne de gauche est pleine :
    // les chaussures y faisaient monter le chevauchement à 52 %, elles restent sous le bas.
    echellesCategorie: { haut: 1.2, pull: 1.2, veste: 1.2, manteau: 1.2, pantalon: 1.2, jean: 1.2, jupe: 1.2, short: 1.2 },
    hauteurBasMax: 0.92,
    refsSansSac: { chaussures: { x: 26, y: 88, l: 34, angle: 0 } },
    sansMiroir: true,
    maxAccessoires: [1, 0],
    ecartAccessoireMax: 12,
    refs: { ...REF_HOME, ...HOME_BAS },
    refsGroupe: HOME_BAS,
    refsDessus: HOME_DESSUS,
    refsRobe: HOME_ROBE,
    masquerCouche: true,
    // Accessoire à place fixe (02/11/2026) : à droite au milieu, la place qu'il prenait déjà dans toutes les tenues mesurées ; puis les coins.
    placesAccessoires: [
      { x: 90, y: 0.55, l: 15 },
      { x: 90, y: 0.12, l: 15 },
      { x: 10, y: 0.9, l: 15 },
      { x: 10, y: 0.12, l: 15 },
      { x: 90, y: 0.9, l: 15 },
    ],
    // Les collants ne sont plus masqués sur l'accueil (14/10/2026, demandé) : ils s'y montrent avec la photo du catalogue (resolveHeroImage),
    // le visuel à plat qui ne se lisait pas (08/10/2026) n'étant plus utilisé pour eux.
    slotsAccessoires: SLOTS_HOME,
  },
  "look-detail": {
    hauteur: 126,
    marge: 5,
    // Même réglage que l'accueil (14/10/2026) : 75 % de la zone couverte au lieu de 65 % ; le sac et les chaussures +25 % (plus petite
    // pièce : 41 % de la zone au lieu de 36 %).
    resserrement: 0.7,
    // Le bas comme sur l'accueil (14/10/2026) : de 62 à 69 % de la hauteur de la zone. Le sac et les chaussures ne sont PAS agrandis : essayé
    // (× 1,25) le même jour, ils prenaient la place de la pièce héro et du bas, et un accessoire de l'accueil (les collants) sortait de la planche.
    echellesCategorie: { pantalon: 1.2, jean: 1.2, jupe: 1.2, short: 1.2 },
    hauteurBasMax: 0.92,
    refsSansSac: { chaussures: { x: 20, y: 98, l: 36, angle: 0 } },
    chevauchementMax: 0.3,
    masqueMax: 0.3,
    // 28 px sur les 278 px de large de la planche : la ligne de badges se pose par-dessus la zone, jamais sur une pièce.
    margeHaute: 10,
    // Accessoires à place fixe (02/11/2026) : à droite au milieu (leur place la plus fréquente avant), puis les coins du haut, puis les
    // replis — aucun accessoire perdu sur les tenues mesurées.
    placesAccessoires: [
      { x: 90, y: 0.62, l: 18 },
      { x: 89, y: 0.14, l: 18 },
      { x: 11, y: 0.14, l: 18 },
      { x: 89, y: 0.88, l: 18 },
      { x: 11, y: 0.88, l: 18 },
      { x: 50, y: 0.92, l: 18 },
      { x: 11, y: 0.6, l: 18 },
    ],
    // Deux accessoires au plus dans le flat lay principal (calibrage du 08/10/2026).
    maxAccessoires: [2, 2],
    ecartAccessoireMax: 14,
    refs: {
      hero: { x: 64, y: 34, l: 58, angle: 3 },
      secondaire: { x: 28, y: 27, l: 50, angle: -4 },
      bas: { x: 50, y: 68, l: 44, angle: -5 },
      chaussures: { x: 80, y: 100, l: 36, angle: -7 },
      sac: { x: 20, y: 98, l: 36, angle: -4 },
      couche: { x: 0, y: 0, l: 0, angle: -3 },
      accessoire: { x: 10, y: 8, l: 18, angle: 9 },
    },
    // Un bas héro avec une couche : le groupe des hauts à gauche, le bas à droite, boots sous le groupe, sac contre le bas.
    refsGroupe: {
      secondaire: { x: 27, y: 31, l: 44, angle: -3 },
      hero: { x: 71, y: 50, l: 46, angle: 3 },
      // y 106 au lieu de 101 (04/11/2026) : avec les proportions, le pull grandit et le t-shirt posé dessous descend ; à 101, les boots
      // remontaient à sa hauteur sur 4 graines sur 40 (« boots sous le groupe »). À 106 : 0 sur 40, avec ou sans les proportions.
      chaussures: { x: 25, y: 106, l: 36, angle: -6 },
      sac: { x: 75, y: 104, l: 33, angle: 4 },
    },
    // Une robe : centrée, la surcouche derrière à droite, sac et chaussures dessous de part et d'autre.
    refsRobe: {
      hero: { x: 46, y: 46, l: 58, angle: 3 },
      secondaire: { x: 76, y: 30, l: 46, angle: 4 },
      sac: { x: 20, y: 100, l: 36, angle: -4 },
      chaussures: { x: 74, y: 104, l: 36, angle: -6 },
    },
    slotsAccessoires: [
      { x: 90, y: 66, l: 18, angle: 8 },
      { x: 10, y: 12, l: 18, angle: -8 },
      { x: 50, y: 118, l: 20, angle: 6 },
      // Les coins restants (14/10/2026) : des pièces plus grandes couvraient les trois emplacements d'avant, l'accessoire était écarté.
      { x: 90, y: 12, l: 18, angle: 8 },
      { x: 10, y: 66, l: 18, angle: -8 },
      { x: 10, y: 118, l: 18, angle: -6 },
      { x: 90, y: 118, l: 18, angle: 6 },
    ],
  },
  capsule: { hauteur: 100, marge: 4, maxAccessoires: [1, 1], ecartAccessoireMax: 12, refs: REF_HOME, slotsAccessoires: SLOTS_HOME },
  dressing: { hauteur: 100, marge: 4, maxAccessoires: [1, 1], ecartAccessoireMax: 12, refs: REF_HOME, slotsAccessoires: SLOTS_HOME },
  packing: { hauteur: 100, marge: 4, maxAccessoires: [2, 1], ecartAccessoireMax: 12, refs: REF_HOME, slotsAccessoires: SLOTS_HOME },
};

/** La hauteur de la zone d'un contexte, en unités de largeur : la zone d'affichage garde cette proportion. */
export function hauteurDuContexte(contexte: ContexteFlatLay): number {
  return CONTEXTES[contexte].hauteur;
}

/**
 * Profondeur (08/10/2026, demandé : « le manteau ou la veste doivent être derrière ») : la veste et le manteau sont
 * TOUJOURS au fond, héros ou non ; le bas et la robe viennent ensuite, le haut par-dessus (il rentre dans le bas),
 * puis chaussures, sac et accessoires.
 */
function profondeur(role: RoleFlatLay, cat: CategoryKey): number {
  if (DESSUS.includes(cat)) return 10;
  if (role === "chaussures") return 40;
  if (role === "sac") return 50;
  if (role === "accessoire") return 60;
  // La couche est derrière le haut qu'elle double (« sous / légèrement derrière le pull »), devant le bas.
  if (role === "couche") return 25;
  return HAUTS.includes(cat) ? 30 : 20;
}

/** Une graine d'identité de look → un générateur pseudo-aléatoire stable (FNV-1a, puis mulberry32). */
export function generateur(graine: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < graine.length; i++) {
    h ^= graine.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Marge de sécurité par défaut (celle du hero de l'accueil) : autour de la composition, en unités de zone. */
export const MARGE_SECURITE = 4;

/**
 * Les limites d'inclinaison du brief « calibrage final » (08/10/2026), par rôle, en degrés : héro ±4, pièces secondaires ±5
 * (le bas en est une), chaussures ±8, sac ±6, accessoires ±10. Elles bornent TOUT angle — celui du gabarit, son jitter, le
 * miroir et l'inclinaison préférée d'une pièce. Elles remplacent les 8° / −12° de la maquette du 07/10, plus marqués.
 */
export const LIMITE_INCLINAISON: Record<RoleFlatLay, number> = { hero: 4, secondaire: 5, couche: 5, bas: 5, chaussures: 8, sac: 6, accessoire: 10 };

/** Chevauchement maximal entre deux pièces (part de la plus petite) et part maximale d'une pièce masquée par celles du dessus. */
export const CHEVAUCHEMENT_MAX = 0.18;
export const MASQUE_MAX = 0.2;
/** Largeur maximale de la pièce héro, en part de la largeur de la zone. */
export const LARGEUR_HERO_MAX = 58;
/** Un accessoire plus étroit que cette part de la zone n'apporte rien à la planche principale. */
export const LARGEUR_ACCESSOIRE_MIN = 8;

type Boite = { x0: number; x1: number; y0: number; y1: number };
const boiteTournee = (p: { x: number; y: number; l: number; h: number; angle: number }): Boite => {
  const r = (Math.abs(p.angle) * Math.PI) / 180;
  const w = p.l * Math.cos(r) + p.h * Math.sin(r);
  const hh = p.l * Math.sin(r) + p.h * Math.cos(r);
  return { x0: p.x - w / 2, x1: p.x + w / 2, y0: p.y - hh / 2, y1: p.y + hh / 2 };
};
const ecart = (a: Boite, b: Boite) => Math.max(0, Math.max(a.x0 - b.x1, b.x0 - a.x1), Math.max(a.y0 - b.y1, b.y0 - a.y1));
const aire = (b: Boite) => Math.max(0, b.x1 - b.x0) * Math.max(0, b.y1 - b.y0);
const recouvrement = (a: Boite, b: Boite) => aire({ x0: Math.max(a.x0, b.x0), x1: Math.min(a.x1, b.x1), y0: Math.max(a.y0, b.y0), y1: Math.min(a.y1, b.y1) });

/** Le rang d'importance d'un accessoire : un accessoire de tenue (ceinture, foulard) passe avant un bijou, trop petit pour une planche. */
const rangAccessoire = (cat: CategoryKey) => (cat === "accessoire" ? 0 : 1);

/** L'importance d'une pièce quand il faut en écarter une : la plus importante ne bouge pas. */
const IMPORTANCE: Record<RoleFlatLay, number> = { hero: 5, couche: 4.5, bas: 4, secondaire: 3, chaussures: 2, sac: 2, accessoire: 1 };

/**
 * CHEVAUCHEMENTS (calibrage du 08/10/2026) : deux pièces ne se recouvrent pas de plus de 18 % de la plus petite, et une pièce
 * n'est jamais masquée à plus de 20 % par celles qui sont au-dessus. Mesuré sur la boîte tournée de chaque pièce — une mesure
 * prudente : la silhouette réelle (un pull, un pantalon) laisse du vide dans sa boîte. La pièce la moins importante s'écarte,
 * de proche en proche, par l'axe où elle pénètre le moins ; la composition est ensuite ajustée à la zone comme d'habitude.
 */
function desserrer<T extends { id: number; x: number; y: number; l: number; h: number; angle: number; z: number; role: RoleFlatLay; groupeAvec?: number }>(pieces: T[], chevauchementMax = CHEVAUCHEMENT_MAX, masqueMax = MASQUE_MAX): void {
  for (let tour = 0; tour < 120; tour++) {
    let bouge = false;
    for (let i = 0; i < pieces.length; i++) {
      for (let j = i + 1; j < pieces.length; j++) {
        const a = pieces[i];
        const b = pieces[j];
        // Une couche et la pièce qu'elle double se chevauchent à dessein (≤ 18 %, réglé à la pose) : on ne les sépare pas.
        if (a.groupeAvec === b.id || b.groupeAvec === a.id) continue;
        const ba = boiteTournee(a);
        const bb = boiteTournee(b);
        const commun = recouvrement(ba, bb);
        if (commun <= 0) continue;
        const part = commun / Math.min(aire(ba), aire(bb));
        const dessus = a.z > b.z ? a : b;
        const dessous = dessus === a ? b : a;
        // Le masquage se cumule : une veste cachée à 14 % par le haut et à 13 % par le bas l'est à 27 %.
        const bd = boiteTournee(dessous);
        const masque = pieces.filter((o) => o.z > dessous.z).reduce((s, o) => s + recouvrement(bd, boiteTournee(o)), 0) / aire(bd);
        if (part <= chevauchementMax && masque <= masqueMax) continue;
        const [fixe, mobile] = IMPORTANCE[a.role] >= IMPORTANCE[b.role] ? [a, b] : [b, a];
        const bf = boiteTournee(fixe);
        const bm = boiteTournee(mobile);
        const penX = Math.min(bf.x1, bm.x1) - Math.max(bf.x0, bm.x0);
        const penY = Math.min(bf.y1, bm.y1) - Math.max(bf.y0, bm.y0);
        if (penX <= penY) mobile.x += mobile.x >= fixe.x ? 1 : -1;
        else mobile.y += mobile.y >= fixe.y ? 1 : -1;
        bouge = true;
      }
    }
    if (!bouge) break;
  }
}

export interface OptionsFlatLay {
  contexte?: ContexteFlatLay;
  /**
   * Un des six templates (flatLayTemplates.ts) : ses emplacements remplacent ceux du contexte pour les rôles qu'il définit. Absent ou sans
   * gabarit pour ce contexte : le moteur compose exactement comme avant. Rien d'autre ne change — rôles, échelles, collisions, graine.
   */
  template?: TemplateFlatLay | null;
  /** true : jamais de planche en miroir (la silhouette de chargement, qui ignore la graine du look à venir). */
  sansMiroir?: boolean;
  /**
   * Places en plus du maximum du contexte (14/10/2026) : une pièce CONSEILLÉE posée à côté de la tenue (la veste du soir sur l'accueil) ne
   * doit pas prendre la place d'une pièce de la tenue.
   */
  piecesEnPlus?: number;
  /**
   * La hauteur RÉELLE de la zone, en unités de largeur (14/10/2026) : celle du cadre que l'écran donne à la planche, au lieu du format fixe du
   * contexte. Sans elle, une planche au format 100/126 posée dans un cadre plus large laissait ses bords vides (Tenue : 32 px à 390 px).
   */
  hauteurZone?: number;
  /** false : les accessoires reprennent la règle d'avant le 02/11/2026 (le levier de l'audit avant / après, scripts/flatlay-ancrages.audit.ts). */
  accessoiresFixes?: boolean;
  /** false : les tailles d'avant le 04/11/2026, réglées rôle par rôle (le levier de la mesure avant / après de PROPORTION_PIECE). */
  proportions?: boolean;
  /** Levier de mesure : `false` reproduit l'avant du 16/11/2026 (une robe seule sans priorité de taille sur ses accessoires). */
  robeDominante?: boolean;
  /** Levier de mesure de la composition par recette (17/11/2026, RECETTES_EN_PRODUCTION) : `false` la règle d'avant, `true` la recette. */
  recettes?: boolean;
  /** Levier de mesure (17/11/2026) : le chevauchement des colonnes d'une recette, en part de la plus étroite des deux (0 : côte à côte). */
  chevauchement?: number;
  /** Levier de mesure (17/11/2026) : la hauteur permise aux colonnes de côté d'une recette, en part des pièces principales. */
  hauteurCotes?: number;
  /** Les collants posés en hauteur, comme un bas (par défaut) ; `false` : en petit accessoire (essayé le 16/11/2026 avec des collants pliés). */
  collantsEnBas?: boolean;
  /**
   * true : le t-shirt porté sous un pull est dessiné (05/11/2026, Capsule › Composer : la personne y choisit chaque pièce, et un haut
   * choisi mais invisible donnait des flèches « Hauts » qui ne changeaient rien). Partout ailleurs, la règle commune le laisse hors planche.
   */
  afficherCouche?: boolean;
}

/**
 * LES PIÈCES REPRÉSENTATIVES (09/10/2026, hero-home : « 3 à 4 pièces bien lisibles ») : quand la tenue en compte plus que le contexte n'en
 * pose, on garde celles qui disent la tenue — la robe, le manteau ou la veste, le bas, le haut, puis les chaussures et le sac. Un second haut
 * ou une seconde veste pèse moins que le premier. Une pièce dont le visuel est une photo brute (`photoBrute`) passe après les visuels
 * produit : elle est écartée de la planche tant qu'il reste au moins 3 autres pièces — sauf les chaussures, toujours gardées (14/10/2026).
 * Jamais la tenue réelle : seul l'aperçu change.
 */
const POIDS_REPRESENTATIF: Partial<Record<CategoryKey, number>> = {
  robe: 5, combinaison: 5, manteau: 4.6, pantalon: 4.5, jean: 4.5, jupe: 4.5, short: 4.3, haut: 4.4, pull: 4.4, veste: 4.2, chaussures: 3, sac: 2.5, accessoire: 1, bijou: 0.5,
};
export function pieceRepresentatives<T extends { id: number; cat: CategoryKey; photoBrute?: boolean }>(pieces: T[], max: number): { gardees: T[]; ecartees: T[] } {
  // Les CHAUSSURES restent, même en photo brute (14/10/2026, signalé deux fois : la tenue de l'accueil s'affichait sans ses chaussures,
  // écartées parce que leur visuel était une photo) : une tenue sans chaussures se lit incomplète. Les autres photos brutes passent après.
  const proprement = pieces.filter((q) => !q.photoBrute || q.cat === "chaussures");
  // Au moins trois pièces dans la planche : sans assez de visuels produit, les photos brutes restent.
  const candidates = proprement.length >= Math.min(3, pieces.length) ? proprement : pieces;
  if (candidates.length <= max) return { gardees: candidates, ecartees: pieces.filter((q) => !candidates.includes(q)) };
  const famille = (c: CategoryKey) => (["haut", "pull"].includes(c) ? "haut" : ["veste", "manteau"].includes(c) ? "dessus" : c);
  const deja = new Map<string, number>();
  const note = new Map<T, number>();
  for (const q of [...candidates].sort((a, b) => (POIDS_REPRESENTATIF[b.cat] ?? 1) - (POIDS_REPRESENTATIF[a.cat] ?? 1))) {
    const f = famille(q.cat);
    const n = deja.get(f) ?? 0;
    deja.set(f, n + 1);
    // Le second d'une même famille (un autre haut, une autre veste) vaut 60 % du premier.
    note.set(q, (POIDS_REPRESENTATIF[q.cat] ?? 1) * (n === 0 ? 1 : 0.6));
  }
  const gardees = [...candidates].sort((a, b) => note.get(b)! - note.get(a)!).slice(0, max);
  return { gardees: candidates.filter((q) => gardees.includes(q)), ecartees: pieces.filter((q) => !gardees.includes(q)) };
}

/** `masquees` : les pièces de la tenue que le contexte ne pose pas dans la planche (le t-shirt de l'accueil) — elles restent dans le look. */
export function composerFlatLay(
  pieces: PieceFlatLay[],
  graine: string,
  options: OptionsFlatLay = {}
): { pieces: PlacementFlatLay[]; ecartees: number[]; masquees: number[] } {
  const config = CONTEXTES[options.contexte ?? "hero-home"];
  const hauteurZone = options.hauteurZone ?? config.hauteur;
  const retirees = pieces.filter((p) => !!p.accessoireType && !!config.accessoiresMasques?.includes(p.accessoireType));
  const compatibles = pieces.filter((p) => p.flatLayCompatible !== false && !retirees.includes(p));
  // Un contexte qui limite le nombre de pièces (hero-home) ne pose que les plus représentatives ; les autres restent dans la tenue.
  const proportionnee = options.proportions !== false;
  // UNE SEULE RÈGLE POUR TOUS LES HEROS (05/11/2026, demandé : « en faire une règle commune pour éviter que chaque écran ait son propre
  // traitement »). En colonnes, l'accueil pose toutes les pièces comme la Tenue du jour : la limite de 4 pièces (09/10/2026) venait des
  // chevauchements de l'ancien moteur, que la grille n'a plus. La même tenue montre donc les mêmes pièces sur les deux écrans.
  const choix = config.maxPieces && !proportionnee ? pieceRepresentatives(compatibles, config.maxPieces + (options.piecesEnPlus ?? 0)) : { gardees: compatibles, ecartees: [] as PieceFlatLay[] };
  const tous = attribuerRoles(choix.gardees);
  // Le groupe stylistique se décide sur TOUTE la tenue : un t-shirt masqué (hero-home) ne défait pas le gabarit pull + pantalon.
  // Seule une couche de haut (t-shirt sous un pull) fait un groupe et se masque sur l'accueil : une veste en plus reste dans la planche.
  // Une chemise sous un pull n'en est pas une : elle se voit, elle reste posée (11/12/2026).
  const coucheHaut = (r: { piece: { cat: CategoryKey; coucheVisible?: boolean }; role: RoleFlatLay }) =>
    r.role === "couche" && HAUTS.includes(r.piece.cat) && !r.piece.coucheVisible;
  const avecCouche = tous.some((r) => r.role === "couche" && HAUTS.includes(r.piece.cat));
  const masquees = [
    ...((proportionnee || config.masquerCouche) && !options.afficherCouche ? tous.filter(coucheHaut).map((r) => r.piece.id) : []),
    ...retirees.map((p) => p.id),
    ...choix.ecartees.map((p) => p.id),
  ];
  // En colonnes, le t-shirt sous un pull reste dans la tenue mais n'est posé sur AUCUN hero (règle commune du 05/11/2026 ; l'accueil le
  // masquait déjà depuis le 09/10/2026) : il ouvrait une troisième colonne et rapetissait toute la planche.
  const roles = (proportionnee || config.masquerCouche) && !options.afficherCouche ? tous.filter((r) => !coucheHaut(r)) : tous;
  if (!roles.length) return { pieces: [], ecartees: [], masquees };
  const alea = generateur(graine);
  const dans = (min: number, max: number) => min + (max - min) * alea();
  // La veste ou le manteau héros se pose toujours à DROITE (maquette) : pas de miroir. Sinon le sens est tiré par la graine.
  const heroDessus = DESSUS.includes(roles[0].piece.cat);
  const heroRobe = ROBES.includes(roles[0].piece.cat);
  // Un bas héro avec une couche : le groupe des hauts à gauche, le bas à droite — jamais en miroir (la couche reste lisible).
  const groupe = !heroRobe && !heroDessus && BAS.includes(roles[0].piece.cat) && avecCouche;
  const miroir = !heroDessus && !groupe && !options.sansMiroir && !config.sansMiroir && alea() < 0.5;
  const nb = roles.length;
  // 2–3 pièces : composition plus ouverte (un peu plus grandes). 6 et plus : on réduit le secondaire et on limite les accessoires.
  const echelleGlobale = nb <= 3 ? 1.1 : 1;
  // Un template (13/10/2026) ne vaut que sur les contextes qui montrent une tenue entière en grand ; les autres gardent leur gabarit.
  const template = options.template && (options.contexte === "look-detail" || options.contexte === "hero-home") ? options.template : null;
  const gabaritTemplate = template ? GABARITS_TEMPLATES[template] : null;
  const sansSac = !roles.some((r) => r.role === "sac");
  const refDe = (role: RoleFlatLay): Ref => (gabaritTemplate?.[role]) || (sansSac && !heroRobe && !heroDessus && config.refsSansSac?.[role]) || (heroRobe && config.refsRobe?.[role]) || (heroDessus && config.refsDessus?.[role]) || (groupe && config.refsGroupe?.[role]) || config.refs[role];

  // Les accessoires : on garde les plus utiles, en nombre limité par le contexte et le nombre de pièces.
  const accessoires = roles.filter((r) => r.role === "accessoire").sort((a, b) => rangAccessoire(a.piece.cat) - rangAccessoire(b.piece.cat));
  // En colonnes, deux accessoires au plus sur tous les heros (la règle commune du 05/11/2026) : visibles, sans prendre le dessus.
  const parRecette = proportionnee && (options.recettes ?? RECETTES_EN_PRODUCTION);
  const chevauchement = options.chevauchement ?? CHEVAUCHEMENT_RECETTE;
  const hauteurCotes = options.hauteurCotes ?? HAUTEUR_COTES_RECETTE;
  const plafond = proportionnee ? (parRecette ? ACCESSOIRES_EN_RECETTE : ACCESSOIRES_EN_GRILLE) : config.maxAccessoires[nb >= 6 ? 1 : 0];
  const gardes = new Set(accessoires.slice(0, plafond).map((r) => r.piece));
  const ecartees: number[] = accessoires.filter((r) => !gardes.has(r.piece)).map((r) => r.piece.id);

  const placer = (piece: PieceFlatLay, role: RoleFlatLay, ref: Ref) => {
    const visualScale = echelleVisuelle(role, piece.cat) * (piece.visualScale && piece.visualScale > 0 ? piece.visualScale : 1);
    const ratio = piece.ratio > 0 ? piece.ratio : 1;
    // Les proportions entre pièces (PROPORTION_PIECE) : une taille rapportée au bas, la même échelle pour toute la planche. Ni l'échelle
    // par catégorie du contexte, ni la réduction des tenues de 6 pièces : elles fausseraient le rapport entre les pièces. La couche et les
    // accessoires gardent leur règle.
    const proportion = proportionnee && role !== "accessoire" && role !== "couche" ? PROPORTION_PIECE[piece.cat] : undefined;
    let l: number;
    if (proportion) {
      // `visualScale` n'y entre pas : il corrigeait les largeurs réglées rôle par rôle ; ici la taille d'une pièce, silhouette d'une pièce
      // manquante comprise, est celle qu'aurait la pièce.
      const taille = proportion * UNITE_PROPORTIONS * hauteurZone * dans(0.98, 1.02);
      l = PROPORTION_PAR_COTE.includes(piece.cat) ? (ratio >= 1 ? taille : taille * ratio) : taille * ratio;
      l *= ECHELLES_PIECES[piece.id] ?? 1;
    } else {
      l = ref.l * visualScale * dans(0.97, 1.03) * echelleGlobale * (config.echellesCategorie?.[piece.cat] ?? 1);
      if (nb >= 6 && (role === "secondaire" || role === "accessoire")) l *= 0.88;
    }
    // Une pièce haute ne dépasse pas 78 % de la hauteur de la zone.
    const hMax = hauteurZone * (BAS.includes(piece.cat) && config.hauteurBasMax ? config.hauteurBasMax : 0.78);
    if (l / ratio > hMax) l = hMax * ratio;
    // Correction ponctuelle d'une pièce (flatLayTemplates.ts) : seulement avec un template ; sans lui, aucune.
    const corr = template ? CORRECTIONS_PIECES[piece.id] : undefined;
    if (corr?.echelle) l *= corr.echelle;
    const r = ref.resserre === false ? 1 : (config.resserrement ?? 1);
    let cx = 50 + (ref.x - 50) * r + dans(-2, 2) + (corr?.dx ?? 0);
    const cy = 50 + (ref.y - 50) * r + dans(-2, 2) + (hauteurZone - 100) / 2 + (corr?.dy ?? 0);
    const lim = LIMITE_INCLINAISON[role];
    let angle = ref.angle + dans(-1.5, 1.5);
    if (typeof piece.preferredRotation === "number") angle = piece.preferredRotation;
    if (miroir) {
      cx = 100 - cx;
      angle = -angle;
    }
    angle = Math.max(-lim, Math.min(lim, angle));
    // Toutes les pièces à plat, droites, dans tous les contextes (accueil le 09/10/2026, puis tous les hero de l'app) : « rotation = 0deg pour
    // tous les articles » — ni gabarit, ni graine, ni inclinaison préférée. Les angles des gabarits restent écrits : ils bornent encore
    // la boîte tournée d'un éventuel retour en arrière, mais n'ont plus d'effet.
    angle = 0;
    return { id: piece.id, cat: piece.cat, role, visualScale, x: cx, y: cy, l, h: l / ratio, angle, z: corr?.z ?? profondeur(role, piece.cat) };
  };

  /**
   * LA PLANCHE EN DEUX COLONNES (05/11/2026, six planches de référence de la propriétaire, toutes composées ainsi ; elle avait d'abord
   * retenu « les tailles seulement », puis demandé d'améliorer les proportions partout sur ces modèles). À gauche le haut puis le bas, ou la
   * robe seule ; à droite la veste ou le manteau, la couche, le sac, les chaussures, puis l'accessoire. Chaque pièce a la taille
   * PROPORTION_PIECE, bornée à la largeur d'une colonne ; la colonne la plus courte répartit ses pièces sur la hauteur de l'autre. Aucun
   * chevauchement, aucune graine : la même tenue donne la même planche. L'ajustement à la zone vient ensuite, comme pour l'autre moteur.
   */
  const grille = (): PlacementFlatLay[] => {
    const U = UNITE_PROPORTIONS * hauteurZone;
    const largeurMax = 0.95 * U;
    // Des écarts resserrés (05/11/2026, « certains vêtements pourraient être légèrement agrandis pour mieux remplir l'espace ») : l'espace
    // rendu va aux pièces, la planche étant ensuite ajustée à la zone.
    const ecartV = 0.04 * U;
    const ecartH = 0.07 * U;
    const poser = (piece: PieceFlatLay, role: RoleFlatLay): PlacementFlatLay => {
      const ratio = piece.ratio > 0 ? piece.ratio : 1;
      // Les collants se posent comme un bas, en hauteur (05/11/2026, vu en rendu réel : posés comme un accessoire, ils faisaient la taille
      // d'une paire de boucles d'oreilles).
      // Depuis le 16/11/2026 (demandé : « le collant présenté comme un accessoire complémentaire ») : leur visuel les montre pliés, et
      // ils se posent comme un accessoire. `collantsEnBas` (levier de mesure) reproduit la pose d'avant.
      const collants = piece.accessoireType === "Collants" && options.collantsEnBas !== false;
      const t = (collants ? (parRecette ? PROPORTION_COLLANTS_RECETTE : PROPORTION_COLLANTS) : ((parRecette ? PROPORTION_RECETTE[piece.cat] : undefined) ?? PROPORTION_PIECE[piece.cat] ?? 0.5)) * U;
      let l = PROPORTION_PAR_COTE.includes(piece.cat) && !collants ? (ratio >= 1 ? t : t * ratio) : t * ratio;
      l *= ECHELLES_PIECES[piece.id] ?? 1;
      if (l > largeurMax) l = largeurMax;
      return { id: piece.id, cat: piece.cat, role, visualScale: 1, x: 0, y: 0, l, h: l / ratio, angle: 0, z: profondeur(role, piece.cat) };
    };
    const posees = roles.filter((r) => r.role !== "accessoire" || gardes.has(r.piece));
    const aGauche = (r: { piece: PieceFlatLay; role: RoleFlatLay }) =>
      ROBES.includes(r.piece.cat) || (BAS.includes(r.piece.cat) && r.role !== "accessoire") || (HAUTS.includes(r.piece.cat) && r.role !== "couche" && r.role !== "accessoire");
    const rangG = (c: CategoryKey) => (BAS.includes(c) ? 1 : 0);
    const rangD = (r: { piece: PieceFlatLay; role: RoleFlatLay }) =>
      DESSUS.includes(r.piece.cat) ? 0 : r.role === "couche" ? 1 : r.role === "sac" ? 2 : r.role === "chaussures" ? 3 : 4;
    const gauche = posees.filter(aGauche).sort((a, b) => rangG(a.piece.cat) - rangG(b.piece.cat));
    const droite = posees.filter((r) => !aGauche(r)).sort((a, b) => rangD(a) - rangD(b));
    if (!gauche.length && droite.length > 1) gauche.push(droite.shift()!);
    const hauteurDe = (c: PlacementFlatLay[]) => c.reduce((t, q) => t + q.h, 0) + ecartV * (c.length - 1);
    // UNE TROISIÈME COLONNE QUAND ELLE AGRANDIT LA PLANCHE (05/11/2026, vu en rendu réel : robe, sac à dos, mocassins, collants, boucles
    // d'oreilles — quatre pièces empilées à droite, toute la planche réduite d'autant, la robe à 40 % de la hauteur). Deux dispositions sont
    // essayées — tout à droite, ou une colonne de plus dès que la droite dépasse la hauteur de la gauche — et la planche retient celle qui
    // donne les pièces les plus grandes une fois ajustées à la zone. Trois colonnes au plus.
    const premiere = gauche.map(({ piece, role }) => poser(piece, role));
    // Les accessoires (hors collants, posés comme un vêtement) ne prolongent plus la colonne de droite : chacun va dans la colonne la plus
    // courte, sous ses pièces (05/11/2026, « éviter que les accessoires soient trop regroupés dans un coin ou trop éloignés de la tenue »).
    const estPetit = (r: { piece: PieceFlatLay; role: RoleFlatLay }) => r.role === "accessoire" && (r.piece.accessoireType !== "Collants" || options.collantsEnBas === false);
    const droiteposee = droite.filter((r) => !estPetit(r)).map(({ piece, role }) => poser(piece, role));
    const petits = droite.filter(estPetit).map(({ piece, role }) => poser(piece, role));
    const disposer = (capacite: number): PlacementFlatLay[][] => {
      const suivantes: PlacementFlatLay[][] = [];
      for (const q of droiteposee) {
        const courante = suivantes[suivantes.length - 1];
        if (courante && (suivantes.length >= 2 || hauteurDe(courante) + ecartV + q.h <= capacite)) courante.push(q);
        else suivantes.push([q]);
      }
      const cols = [premiere.slice(), ...suivantes].filter((c) => c.length);
      for (const q of petits) {
        if (!cols.length) cols.push([]);
        cols.reduce((m, c) => (hauteurDe(c) < hauteurDe(m) ? c : m)).push(q);
      }
      return cols;
    };
    const largeurUtile = 100 - 2 * config.marge;
    const hauteurUtile = hauteurZone - (config.margeHaute ?? config.marge) - config.marge;
    const echelle = (cols: PlacementFlatLay[][]) => {
      const W = cols.reduce((t, c) => t + Math.max(...c.map((q) => q.l)), 0) + ecartH * (cols.length - 1);
      const Hc = Math.max(...cols.map(hauteurDe));
      return Math.min(largeurUtile / W, hauteurUtile / Hc);
    };
    // UNE TROISIÈME COLONNE QUAND ELLE AGRANDIT LA PLANCHE (05/11/2026, vu en rendu réel : quatre pièces empilées à droite, la robe à 40 % de
    // la hauteur). Plusieurs hauteurs de colonne sont essayées — tout à droite, puis une colonne de plus à partir de 60 à 130 % de la hauteur
    // de la gauche — et la planche retient la disposition qui donne les pièces les plus grandes une fois ajustées à la zone. Trois colonnes
    // au plus.
    const hGauche = Math.max(hauteurDe(premiere), 1.6 * U);
    const candidates = [disposer(Infinity), ...[0.6, 0.75, 0.9, 1.0, 1.15, 1.3].map((f) => disposer(hGauche * f))];
    // À taille presque égale (3 %), la disposition la plus ÉQUILIBRÉE : des colonnes de hauteurs proches, aucune pièce seule au milieu
    // d'une colonne vide (05/11/2026, « l'équilibre »).
    const desequilibre = (cols: PlacementFlatLay[][]) => {
      const h = cols.map(hauteurDe);
      return (Math.max(...h) - Math.min(...h)) / Math.max(...h);
    };
    const meilleure = Math.max(...candidates.map(echelle));
    // LA ROBE DOMINE (16/11/2026, demandé en capture — une robe, un sac, des bottines et des collants empilés à droite : « la pièce
    // principale doit toujours être dominante, et les accessoires doivent être organisés autour d'elle sans créer une mosaïque de
    // produits »). Quand la tenue tient en UNE pièce principale (robe, combinaison), elle reste seule à gauche, à sa taille ; tout le reste
    // — veste ou manteau, sac, chaussures, collants, accessoires — forme UNE colonne à côté d'elle, jamais plus haute que 90 % de la
    // robe : ses pièces rétrécissent ensemble, à proportions gardées (au plus de moitié). Jamais de troisième colonne.
    const robeSeule = options.robeDominante !== false && premiere.length === 1 && ROBES.includes(premiere[0].cat) && droiteposee.length + petits.length > 0;
    const colonneDeLaRobe = (): PlacementFlatLay[][] => {
      const autres = [...droiteposee, ...petits];
      const ecarts = ecartV * (autres.length - 1);
      const cible = 0.9 * premiere[0].h - ecarts;
      const brute = hauteurDe(autres) - ecarts;
      const f = brute > cible ? Math.max(0.5, cible / brute) : 1;
      for (const q of autres) {
        q.l *= f;
        q.h *= f;
      }
      return [premiere.slice(), autres];
    };
    // LA RECETTE (cf. RECETTES_EN_PRODUCTION) : pièces principales, moyennes, petites — chacune dans sa colonne.
    const principalesOk = premiere.length > 0 && (ROBES.includes(premiere[0].cat) || premiere.some((q) => BAS.includes(q.cat)));
    const recette = (): PlacementFlatLay[][] => {
      const H = hauteurDe(premiere);
      const collants = (q: PlacementFlatLay) => roles.some((r) => r.piece.id === q.id && r.piece.accessoireType === "Collants");
      const dessus = droiteposee.filter((q) => DESSUS.includes(q.cat));
      const sac = droiteposee.filter((q) => q.cat === "sac");
      const chaussures = droiteposee.filter((q) => q.cat === "chaussures");
      const autres = droiteposee.filter((q) => !dessus.includes(q) && !sac.includes(q) && !chaussures.includes(q) && !collants(q));
      for (const q of petits) {
        const f = PETITE_PIECE[q.cat] ?? 1;
        q.l *= f;
        q.h *= f;
      }
      // Avec une veste, elle a sa colonne à elle, à la taille du haut, et les chaussures dessous, alignées sur elle (17/11/2026, demandé :
      // « mets les chaussures à la place du sac, aligne les chaussures et la veste » — un temps le sac, le même jour) ; le sac, les collants
      // et les petites pièces se rangent à côté.
      if (dessus.length)
        for (const q of chaussures) {
          const f = CHAUSSURES_SOUS_VESTE / (PROPORTION_PIECE.chaussures ?? 0.52);
          const ratioQ = q.l / q.h;
          q.l = Math.min(largeurMax, q.l * f);
          q.h = q.l / ratioQ;
        }
      const moyennes = dessus.length ? [...dessus, ...chaussures, ...autres] : [...sac, ...autres, ...chaussures];
      const petitesPieces = [...(dessus.length ? sac : []), ...droiteposee.filter(collants), ...petits];
      const Hc = H * hauteurCotes;
      const ajuster = (c: PlacementFlatLay[]) => {
        if (!c.length) return c;
        const ecarts = ecartV * (c.length - 1);
        const brute = hauteurDe(c) - ecarts;
        const f = brute > Hc - ecarts ? Math.max(0.55, (Hc - ecarts) / brute) : 1;
        for (const q of c) {
          q.l *= f;
          q.h *= f;
        }
        return c;
      };
      const cols = [moyennes, petitesPieces].filter((c) => c.length);
      // Deux colonnes qui tiennent ensemble sous la hauteur principale n'en font qu'une : la planche est plus large, donc plus grande.
      // Jamais avec une veste : elle garde sa colonne à elle (« la veste doit avoir à peu près la taille du haut »).
      if (!dessus.length && cols.length === 2 && hauteurDe(cols[0]) + ecartV + hauteurDe(cols[1]) <= Hc) cols.splice(0, 2, [...cols[0], ...cols[1]]);
      cols.forEach((c) => (c.some((q) => DESSUS.includes(q.cat)) ? c : ajuster(c)));
      // LES PIÈCES PRINCIPALES GARDENT LA HAUTEUR DE LA CARTE (vu au premier rendu : trois colonnes à leur taille élargissaient la planche,
      // et la robe rétrécissait d'un tiers). La largeur que les colonnes de côté peuvent prendre se déduit de la hauteur utile : si elles
      // la dépassent, elles rétrécissent ensemble (au plus de 15 %), jamais les pièces principales ; au-delà, toute la planche se resserre.
      const largeurDe = (c: PlacementFlatLay[]) => Math.max(...c.map((q) => q.l));
      const largeurPrincipale = largeurDe(premiere);
      // Le chevauchement rend aux colonnes de côté la largeur qu'il fait gagner.
      const gagne = cols.reduce((t, c, i) => t + chevauchement * Math.min(largeurDe(c), largeurDe(i ? cols[i - 1] : premiere)), 0);
      const permise = (largeurUtile * H) / hauteurUtile - largeurPrincipale - ecartH * cols.length + gagne;
      // LA VESTE GARDE LA TAILLE DU HAUT (17/11/2026, demandé sur l'avant / après : « agrandis la veste, elle doit avoir à peu près la même
      // taille que le haut ») : ni la hauteur de sa colonne ni la largeur permise ne la rétrécissent ; ses voisines plient à sa place.
      const veste = cols.flat().find((q) => DESSUS.includes(q.cat));
      if (veste) {
        const hautPose = premiere.find((q) => HAUTS.includes(q.cat));
        // 15 % plus haute que le haut (« agrandis encore un peu la veste », le même jour) : une veste est plus longue qu'un t-shirt.
        const cible = (hautPose ? hautPose.h : PROPORTION_PIECE[veste.cat]! * U) * 1.15;
        const ratioV = veste.l / veste.h;
        veste.h = cible;
        veste.l = Math.min(largeurMax, cible * ratioV);
        veste.h = veste.l / ratioV;
      }
      const largeurSans = (c: PlacementFlatLay[]) => Math.max(0, ...c.filter((q) => q !== veste).map((q) => q.l));
      const fixe = veste ? veste.l : 0;
      const prise = cols.reduce((t, c) => t + (c.includes(veste!) ? Math.max(0, largeurSans(c) - fixe) : largeurDe(c)), 0);
      const reste = permise - fixe;
      if (prise > reste && prise > 0) {
        // Au plus de 15 % : en deçà, sac et chaussures ne se lisaient plus (vu au rendu) ; c'est alors toute la planche qui se resserre.
        const f = Math.max(0.85, Math.max(0, reste) / prise);
        for (const q of cols.flat()) {
          if (q === veste) continue;
          q.l *= f;
          q.h *= f;
        }
      }
      // La colonne de la veste ne dépasse pas la hauteur principale : ses voisines rétrécissent, pas elle.
      for (const c of cols) {
        if (!veste || !c.includes(veste)) continue;
        const autres = c.filter((q) => q !== veste);
        const dispo = Hc - veste.h - ecartV * (c.length - 1);
        const brute = autres.reduce((t, q) => t + q.h, 0);
        if (brute > dispo && brute > 0) {
          const f = Math.max(0.5, dispo / brute);
          for (const q of autres) {
            q.l *= f;
            q.h *= f;
          }
        }
      }
      return [premiere.slice(), ...cols];
    };
    const colonnes = parRecette && principalesOk
      ? recette()
      : robeSeule
      ? colonneDeLaRobe()
      : candidates.filter((c) => echelle(c) >= meilleure * 0.97).reduce((m, c) => (desequilibre(c) < desequilibre(m) - 1e-9 ? c : m));
    const H = Math.max(...colonnes.map(hauteurDe));
    let x = 0;
    const enRecette = parRecette && principalesOk;
    for (const [i, c] of colonnes.entries()) {
      const w = Math.max(...c.map((q) => q.l));
      // LE CHEVAUCHEMENT D'UNE RECETTE (17/11/2026, cf. CHEVAUCHEMENT_RECETTE) : la colonne recouvre un peu la précédente.
      if (enRecette && i > 0) x -= chevauchement * Math.min(w, Math.max(...colonnes[i - 1].map((q) => q.l)));
      const reste = H - hauteurDe(c);
      // La colonne la plus courte : l'espace en plus va entre ses pièces (au plus 0,3 U par intervalle), le reste la centre.
      const parIntervalle = c.length > 1 ? Math.min(reste / (c.length - 1), 0.3 * U) : 0;
      let y = (reste - parIntervalle * (c.length - 1)) / 2;
      for (const q of c) {
        q.x = x + w / 2;
        q.y = y + q.h / 2;
        y += q.h + ecartV + parIntervalle;
      }
      x += w + ecartH;
    }
    return colonnes.flat();
  };

  const brut: PlacementFlatLay[] = proportionnee
    ? grille()
    : roles.filter((r) => r.role !== "accessoire" && r.role !== "couche").map(({ piece, role }) => placer(piece, role, refDe(role)));

  if (!proportionnee) desserrer(brut, config.chevauchementMax, config.masqueMax);

  // LA COUCHE (« regroupement stylistique », 08/10/2026) : posée contre la pièce qu'elle double — le haut du second plan, sinon le héro —,
  // juste dessous et légèrement derrière, vers le centre de la planche. Elle recouvre de 14 % de sa hauteur au plus (sous les 18 %) et ne
  // s'éloigne jamais : deux couches d'une même tenue ne sont jamais dans deux coins opposés.
  const coucheRole = proportionnee ? undefined : roles.find((r) => r.role === "couche");
  const ancre = brut.find((q) => q.role === "secondaire") ?? brut.find((q) => q.role === "hero");
  if (coucheRole && ancre) {
    // Une veste en plus se lit plus grande qu'un t-shirt sous un pull : 100 % de son ancre au lieu de 62 %.
    const c = placer(coucheRole.piece, "couche", { ...refDe("couche"), l: ancre.l * (DESSUS.includes(coucheRole.piece.cat) ? 1 : 0.62) });
    const bAncre = boiteTournee(ancre);
    c.x = ancre.x + (ancre.x < 50 ? 1 : -1) * 0.05 * ancre.l;
    c.y = bAncre.y1 - 0.14 * c.h + c.h / 2;
    // Une veste en plus (et non un t-shirt) se pose à côté du bas, du côté de son ancre, en le recouvrant de 15 % au plus : juste sous le
    // haut, elle se retrouvait en grande partie cachée derrière le pantalon (09/10/2026).
    const bas = brut.find((q) => q.role === "bas");
    if (bas && DESSUS.includes(coucheRole.piece.cat)) {
      const bBas = boiteTournee(bas);
      c.x = ancre.x < 50 ? bBas.x0 + 0.15 * c.l - c.l / 2 : bBas.x1 - 0.15 * c.l + c.l / 2;
    }
    brut.push({ ...c, groupeAvec: ancre.id });
  }
  if (!proportionnee) desserrer(brut, config.chevauchementMax, config.masqueMax);

  // Chaque accessoire garde le premier emplacement qui le colle à la composition SANS couvrir une pièce importante ; sinon il est
  // écarté : un petit objet isolé ou posé sur le héro ne sert pas la planche (« 08/10/2026 : un accessoire noir seul sous la robe »).
  const structure = () => brut.map(boiteTournee);
  // En deux colonnes, les accessoires sont posés par la grille (en bas de la colonne de droite) : ni place fixe, ni emplacement du gabarit.
  const fixes = !proportionnee && options.accessoiresFixes !== false && !!config.placesAccessoires?.length;
  // Accessoires à place fixe : posés APRÈS l'ajustement à la zone (plus bas), dans ses coordonnées finales.
  for (const { piece } of fixes || proportionnee ? [] : accessoires.filter((r) => gardes.has(r.piece))) {
    let meilleur: ReturnType<typeof placer> | null = null;
    let meilleurEcart = Infinity;
    // Chaque emplacement est essayé resserré ET tel quel (14/10/2026) : resserré seul, il tombait sur les pièces ; tel quel seul, il
    // s'éloignait de la composition plus serrée — dans les deux cas l'accessoire était écarté (les collants de l'accueil, demandés le même jour).
    const essais = config.resserrement && config.resserrement !== 1 ? config.slotsAccessoires.flatMap((slot) => [slot, { ...slot, resserre: false }]) : config.slotsAccessoires;
    for (const slot of essais) {
      const candidat = placer(piece, "accessoire", slot);
      // Un accessoire de moins de 8 % de la largeur de la zone ne se lit pas : il n'entre pas dans la planche principale.
      if (candidat.l < LARGEUR_ACCESSOIRE_MIN) continue;
      const bc = boiteTournee(candidat);
      const autres = structure();
      const gap = Math.min(...autres.map((b) => ecart(bc, b)));
      const couvre = autres.some((b) => recouvrement(bc, b) > aire(bc) * 0.12);
      if (!couvre && gap < meilleurEcart) {
        meilleur = candidat;
        meilleurEcart = gap;
      }
    }
    if (meilleur && meilleurEcart <= config.ecartAccessoireMax) brut.push(meilleur);
    else ecartees.push(piece.id);
  }

  const bornes = brut.map(boiteTournee);
  const x0 = Math.min(...bornes.map((b) => b.x0));
  const x1 = Math.max(...bornes.map((b) => b.x1));
  const y0 = Math.min(...bornes.map((b) => b.y0));
  const y1 = Math.max(...bornes.map((b) => b.y1));
  // Ajuster l'ensemble à la zone de sécurité : réduit s'il déborde, agrandi d'au plus 10 % s'il reste de la place.
  const largeurUtile = 100 - 2 * config.marge;
  const haut = config.margeHaute ?? config.marge;
  const hauteurUtile = hauteurZone - haut - config.marge;
  const k = Math.min(largeurUtile / (x1 - x0), hauteurUtile / (y1 - y0), (template && REGLAGES_TEMPLATES[template]?.agrandissementMax) || config.agrandissementMax || 1.1);
  const cxEns = (x0 + x1) / 2;
  const cyEns = (y0 + y1) / 2;
  // Le centre de la zone utile : au milieu de la zone quand les deux marges sont égales, plus bas sinon.
  const cyZone = (haut + hauteurZone - config.marge) / 2;
  const heroMax = config.largeurHeroMax ?? LARGEUR_HERO_MAX;
  // Avec les proportions, une pièce héro trop large fait rétrécir TOUTES les pièces sur place, du même facteur : rétrécie seule, elle
  // perdrait sa proportion face aux autres.
  const lHero = (brut.find((p) => p.role === "hero")?.l ?? 0) * k;
  const cTous = proportionnee && lHero > heroMax ? heroMax / lHero : 1;
  const finales: PlacementFlatLay[] = brut.map((p) => {
    const l = p.l * k;
    // La pièce héro reste dominante sans écraser la planche : 58 % de la largeur de la zone au plus (elle rétrécit sur place).
    const c = proportionnee ? cTous : p.role === "hero" && l > heroMax ? heroMax / l : 1;
    return {
      ...p,
      x: 50 + (p.x - cxEns) * k,
      y: cyZone + (p.y - cyEns) * k,
      l: l * c,
      h: p.h * k * c,
    };
  });

  // LES ACCESSOIRES À UNE PLACE FIXE (cf. ConfigContexte.placesAccessoires) : le premier emplacement libre, dans l'ordre du contexte ; aucun :
  // l'accessoire est écarté, comme avant. Pas d'écart maximal à la composition : la place est la même d'une tenue à l'autre.
  if (fixes) {
    const tolere = config.chevauchementMax ?? CHEVAUCHEMENT_MAX;
    const masqueMax = config.masqueMax ?? MASQUE_MAX;
    for (const { piece } of accessoires.filter((r) => gardes.has(r.piece))) {
      const visualScale = echelleVisuelle("accessoire", piece.cat) * (piece.visualScale && piece.visualScale > 0 ? piece.visualScale : 1);
      const ratio = piece.ratio > 0 ? piece.ratio : 1;
      let pose: PlacementFlatLay | null = null;
      for (const place of config.placesAccessoires!) {
        let l = place.l * visualScale;
        // Un accessoire haut (une écharpe pendante) ne dépasse pas 1,4 fois la largeur de sa place.
        if (l / ratio > place.l * 1.4) l = place.l * 1.4 * ratio;
        const candidat: PlacementFlatLay = { id: piece.id, cat: piece.cat, role: "accessoire", visualScale, x: place.x, y: place.y * hauteurZone, l, h: l / ratio, angle: 0, z: profondeur("accessoire", piece.cat) };
        // Dans la zone de sécurité, sans changer sa taille.
        candidat.x = Math.min(100 - config.marge - l / 2, Math.max(config.marge + l / 2, candidat.x));
        candidat.y = Math.min(hauteurZone - config.marge - candidat.h / 2, Math.max(haut + candidat.h / 2, candidat.y));
        const bc = boiteTournee(candidat);
        // Les règles de desserrer : la part commune rapportée à la plus petite des deux (30 % sur ces contextes : la planche remplit sa
        // zone, une place tout à fait libre manque souvent), et le masquage CUMULÉ de chaque pièce qu'il recouvre, lui compris.
        const genant = finales.some((q) => {
          const bq = boiteTournee(q);
          const commun = recouvrement(bc, bq);
          if (commun <= 0) return false;
          if (commun / Math.min(aire(bc), aire(bq)) > tolere) return true;
          const dessus = finales.filter((o) => o.z > q.z).reduce((t, o) => t + recouvrement(bq, boiteTournee(o)), 0);
          return (dessus + commun) / aire(bq) > masqueMax;
        });
        if (genant) continue;
        pose = candidat;
        break;
      }
      if (pose) finales.push(pose);
      else ecartees.push(piece.id);
    }
  }

  return {
    pieces: finales,
    ecartees,
    masquees,
  };
}
