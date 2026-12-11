import { aDesManches } from "./manches";
import { aUnMotif, motifDepuis } from "./motifs";
import { QUATRE_SAISONS } from "./saisons";
import { accessoireTypeFor } from "./attributes";
import { ACCESSOIRE_TYPES, BIJOU_TYPES, CATS, SAC_TYPES, SHOE_TYPES, SUBTYPES } from "./data";
import { seasonDepuisSaisons } from "./saisons";
import type { AccessoireType, BijouType, CapsuleSeason, CategoryKey, Item, Manches, Matiere, Motif, SacType, ShoeType } from "./types";
import type { Cadre } from "./recadrage";


/*
 * IMPORTER UNE TENUE (10/10/2026, option B) — la partie pure de l'écran : le brouillon de chaque objet repéré, ce qui le rend
 * complet, ce qui est créé. La fonction Edge `importer-tenue` rend les objets ; rien n'entre dans le dressing sans l'accord de
 * la personne, et seule une pièce COCHÉE ET COMPLÈTE est créée. Voir docs/importer-tenue.md.
 */

/** Un objet tel que le rend la fonction Edge (forme de `ObjetTenue` côté serveur + l'URL de son fichier). */
export interface ObjetRepere {
  nom: string;
  cat: CategoryKey;
  sousType?: string;
  shoeType?: string;
  sacType?: string;
  bijouType?: string;
  accessoireType?: string;
  couleur: { nom: string; hex: string };
  couleurLue: boolean;
  matiere?: string;
  manches?: Manches;
  motif?: string;
  /** Saisons suggérées par la lecture de la photo (12/10/2026). */
  saisons?: string[];
  /** La boîte lue par le modèle, en fractions de la photo d'origine (coin haut-gauche, largeur, hauteur). */
  boite?: Cadre;
  /** Le rectangle réellement découpé par le serveur (11/12/2026), resserré après vérification ; la boîte à défaut. */
  cadre?: Cadre;
  photo_url: string;
}

/** Ce que la personne voit et modifie pour un objet. */
export interface BrouillonPiece {
  /** Position dans la lecture, stable : sert de clé. */
  cle: number;
  nom: string;
  cat: CategoryKey;
  /** Le modèle : sous-type, type de chaussure, de sac, de bijou ou d'accessoire selon la catégorie. */
  type: string;
  couleur: { nom: string; hex: string };
  /** false : la couleur n'a pas été lue, elle n'est pas présentée comme détectée. */
  couleurLue: boolean;
  matiere?: string;
  manches: Manches | null;
  /** Lu sur la photo, corrigeable ; null = non précisé (facultatif). */
  motif: Motif | null;
  /** Suggérées par la lecture de la photo (modifiables), vides quand le modèle n'est pas sûr : jamais devinées d'un nom. */
  saisons: CapsuleSeason[];
  /** La photo de la pièce ; "" pour un article lu sur un ticket de caisse, qui n'en a pas (une photo peut s'ajouter ensuite). */
  photoUrl: string;
  coche: boolean;
  /** La marque, saisie sur la carte (30/10/2026, sur le modèle de la capture partagée) ; pour un ticket, le magasin. Facultative. */
  marque: string;
  /** Vrai quand la catégorie n'a pas été lue (article de ticket sans catégorie sûre) : à confirmer avant l'ajout. */
  categorieAConfirmer?: boolean;
  /** La taille lue sur un ticket de caisse (« M », « 38 ») ; absente pour une photo. */
  taille?: string;
  /** Le cadre de la pièce sur la photo d'origine (recadrage.ts) : point de départ de « Recadrer ». Absent pour un ticket. */
  cadre?: Cadre;
}

/** Les modèles proposés pour une catégorie (même liste que « Ajouter une pièce »). */
export function modelesDe(cat: CategoryKey): string[] {
  if (cat === "chaussures") return SHOE_TYPES;
  if (cat === "sac") return SAC_TYPES;
  if (cat === "bijou") return BIJOU_TYPES;
  if (cat === "accessoire") return ACCESSOIRE_TYPES;
  return SUBTYPES[cat] ?? [];
}

const typeLu = (o: ObjetRepere): string =>
  (o.cat === "chaussures" ? o.shoeType : o.cat === "sac" ? o.sacType : o.cat === "bijou" ? o.bijouType : o.cat === "accessoire" ? o.accessoireType : o.sousType) ?? "";

/** Les objets rendus par le serveur, en brouillons : tous cochés, aucune saison. */
export function brouillonsDepuis(objets: ObjetRepere[]): BrouillonPiece[] {
  return objets.map((o, i) => ({
    cle: i,
    nom: o.nom,
    cat: o.cat,
    type: modelesDe(o.cat).includes(typeLu(o)) ? typeLu(o) : "",
    couleur: o.couleur,
    couleurLue: o.couleurLue,
    matiere: o.matiere,
    manches: aDesManches(o.cat) ? o.manches ?? null : null,
    motif: aUnMotif(o.cat) ? motifDepuis(o.motif) ?? null : null,
    // Les saisons lues sur la photo (12/10/2026, demandé : l'ajout ne doit pas exiger d'action) : une suggestion, modifiable ; vide quand le modèle n'est pas sûr.
    saisons: QUATRE_SAISONS.filter((sa) => o.saisons?.includes(sa)),
    photoUrl: o.photo_url,
    coche: true,
    marque: "",
    cadre: o.cadre ?? o.boite,
  }));
}

/** Changer de catégorie : le modèle et les manches d'avant ne valent plus. */
export function changerCategorie(b: BrouillonPiece, cat: CategoryKey): BrouillonPiece {
  if (cat === b.cat) return { ...b, categorieAConfirmer: false };
  return { ...b, categorieAConfirmer: false, cat, type: "", manches: aDesManches(cat) ? b.manches : null, motif: aUnMotif(cat) ? b.motif : null };
}

export type Manque = "categorie" | "modele" | "manches" | "saisons";

/** Ce qui manque à une pièce pour être créée (dans l'ordre où l'écran le demande). Vide : elle est complète. */
export function manquesDe(b: BrouillonPiece): Manque[] {
  const m: Manque[] = [];
  // Une catégorie à confirmer passe d'abord : le modèle et les manches dépendent d'elle.
  if (b.categorieAConfirmer) m.push("categorie");
  // Comme « Ajouter une pièce » (R-B6) : une chaussure sans type n'est pas enregistrée.
  else if (b.cat === "chaussures" && !b.type) m.push("modele");
  if (!b.categorieAConfirmer && aDesManches(b.cat) && !b.manches) m.push("manches");
  if (b.saisons.length === 0) m.push("saisons");
  return m;
}

/** « Précise les saisons » — la phrase de la ligne d'une carte incomplète, sans rouge. */
export function phraseManque(m: Manque[]): string | null {
  if (m.length === 0) return null;
  if (m.length > 1) return "Précise les détails";
  return m[0] === "saisons" ? "Précise les saisons" : m[0] === "manches" ? "Précise les manches" : m[0] === "categorie" ? "Précise la catégorie" : "Précise le modèle";
}

/** Pièces qui seront créées : cochées ET complètes. */
export function aCreer(bs: BrouillonPiece[]): BrouillonPiece[] {
  return bs.filter((b) => b.coche && manquesDe(b).length === 0);
}

/**
 * Le message sous le bouton quand une pièce cochée est incomplète : « Précise les saisons de [nom] pour l'ajouter. »
 * null quand toutes les pièces cochées sont complètes.
 */
export function messageIncomplet(bs: BrouillonPiece[]): string | null {
  const b = bs.find((x) => x.coche && manquesDe(x).length > 0);
  if (!b) return null;
  const m = manquesDe(b);
  const quoi = m.length > 1 ? "les détails" : m[0] === "saisons" ? "les saisons" : m[0] === "manches" ? "les manches" : "le modèle";
  return `Précise ${quoi} de ${b.nom || "cette pièce"} pour l'ajouter.`;
}

/** Dans un dressing gratuit : au plus `places` cases cochées. `null` : aucune limite à appliquer. */
export function limiterAuxPlaces(bs: BrouillonPiece[], places: number | null): BrouillonPiece[] {
  if (places === null) return bs;
  let reste = places;
  return bs.map((b) => {
    if (!b.coche) return b;
    if (reste > 0) {
      reste -= 1;
      return b;
    }
    return { ...b, coche: false };
  });
}

/** Cocher une case de plus est permis tant que les places le permettent. */
export function peutCocher(bs: BrouillonPiece[], places: number | null): boolean {
  return places === null || bs.filter((b) => b.coche).length < places;
}

/** Plus d'objets cochés que de places : l'écran le dit et propose Premium. */
export function depasseLesPlaces(nbObjets: number, places: number | null): boolean {
  return places !== null && nbObjets > places;
}

/** La pièce telle qu'elle entre au dressing (même forme que celle de `saveItem`). */
export function pieceDepuis(b: BrouillonPiece): Omit<Item, "id"> {
  const nom = b.nom.trim() || "Nouvelle pièce";
  return {
    name: nom,
    cat: b.cat,
    color: b.couleur.nom,
    hex: b.couleur.hex,
    season: seasonDepuisSaisons(b.saisons),
    saisons: b.saisons,
    manches: aDesManches(b.cat) ? b.manches ?? undefined : undefined,
    motif: aUnMotif(b.cat) ? b.motif ?? undefined : undefined,
    shoeType: b.cat === "chaussures" ? ((b.type || undefined) as ShoeType | undefined) : undefined,
    sacType: b.cat === "sac" ? ((b.type || undefined) as SacType | undefined) : undefined,
    bijouType: b.cat === "bijou" ? ((b.type || undefined) as BijouType | undefined) : undefined,
    accessoireType: accessoireTypeFor(b.cat, (b.cat === "accessoire" ? b.type || null : null) as AccessoireType | null, nom),
    subtype: !["chaussures", "sac", "bijou", "accessoire"].includes(b.cat) ? b.type || undefined : undefined,
    matiere: b.matiere as Matiere | undefined,
    brand: b.marque.trim() || undefined,
    size: b.taille || undefined,
    photoUrl: b.photoUrl || undefined,
    worn: null,
  };
}

export const libelleCategorie = (cat: CategoryKey): string => CATS.find(([c]) => c === cat)?.[1] ?? cat;

/** « 3 pièces » / « 1 pièce ». */
export const nPieces = (n: number): string => `${n} ${n <= 1 ? "pièce" : "pièces"}`;

/*
 * PASSAGE DE LA PHOTO D'« AJOUTER UNE PIÈCE » À « IMPORTER UNE TENUE » (11/10/2026, signalé : « il n'y a pas la détection de plusieurs
 * pièces »). Quand l'analyse d'une photo dit qu'elle montre une pièce portée ou plusieurs pièces, la personne peut en détecter toutes les
 * pièces : le fichier d'origine est confié à l'écran d'import, qui le prend à son ouverture et lance la lecture. Une seule lecture : le
 * fichier est vidé dès qu'il est repris, pour qu'un retour sur l'écran ne relance pas un traitement payant.
 */
/** La photo confiée : le fichier, et son URL signée quand « Ajouter une pièce » l'a déjà envoyée (l'import ne la renvoie alors pas une seconde fois). */
export interface PhotoConfiee {
  fichier: File;
  url?: string;
}
let photoConfiee: PhotoConfiee | null = null;
export const confierPhoto = (p: PhotoConfiee | null): void => {
  photoConfiee = p;
};
/** Lecture sans prise : le premier rendu de l'import part déjà en « analyse » sur la photo confiée (aucun éclair de l'écran de choix). */
export const apercuPhotoConfiee = (): PhotoConfiee | null => photoConfiee;
export const reprendrePhoto = (): PhotoConfiee | null => {
  const p = photoConfiee;
  photoConfiee = null;
  return p;
};

/*
 * LES ARTICLES D'UN TICKET DE CAISSE, DANS LA MÊME LISTE (30/10/2026, demandé : « cette présentation d'ajout de plusieurs pièces est
 * valable de façon générale lorsque plusieurs pièces sont ajoutées, pas que pour le ticket »). « Ajouter une pièce » confie le ticket lu
 * à l'écran d'import, qui en fait une carte par article : le nom lu, le magasin en marque, la catégorie, la taille et la couleur quand le
 * ticket les dit. Aucune photo ; aucune saison devinée. Une catégorie que le ticket ne dit pas reste à confirmer.
 */
export interface ArticleTicketConfie {
  nom: string;
  categorie: string | null;
  taille: string | null;
  couleur: { nom: string; hex: string } | null;
  /** Préremplissage enrichi (06/11/2026, lectureTicket.ts) : null ou vide quand le ticket ne permet pas de trancher. Absents d'un ticket lu avant. */
  modele?: string | null;
  manches?: Manches | null;
  motif?: Motif | null;
  saisons?: string[];
}
let ticketConfie: { magasin: string | null; articles: ArticleTicketConfie[] } | null = null;
export const confierTicket = (t: { magasin: string | null; articles: ArticleTicketConfie[] } | null): void => {
  ticketConfie = t;
};
export const apercuTicketConfie = () => ticketConfie;
export const reprendreTicket = () => {
  const t = ticketConfie;
  ticketConfie = null;
  return t;
};

/** Une carte par article du ticket. Couleur par défaut, non présentée comme lue, quand le ticket ne la dit pas. */
export function brouillonsDepuisTicket(t: { magasin: string | null; articles: ArticleTicketConfie[] }): BrouillonPiece[] {
  return t.articles.map((a, i) => {
    const cat = (CATS.some(([c]) => c === a.categorie) ? a.categorie : "haut") as CategoryKey;
    return {
      cle: i,
      nom: a.nom,
      cat,
      // Le modèle, les manches, le motif et les saisons que la lecture a pu établir (06/11/2026) ; jamais d'une autre catégorie.
      type: a.modele && modelesDe(cat).includes(a.modele) ? a.modele : "",
      couleur: a.couleur ?? { nom: "Blanc cassé", hex: "#EDE4D6" },
      couleurLue: Boolean(a.couleur),
      manches: a.manches ?? null,
      motif: a.motif ?? null,
      saisons: QUATRE_SAISONS.filter((x) => (a.saisons ?? []).includes(x)),
      photoUrl: "",
      coche: true,
      marque: t.magasin ?? "",
      categorieAConfirmer: !CATS.some(([c]) => c === a.categorie),
      ...(a.taille ? { taille: a.taille.toUpperCase() } : {}),
    };
  });
}
