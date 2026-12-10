/**
 * Image partageable de la tenue — composée dans le navigateur, sans backend.
 *
 * POURQUOI C'EST POSSIBLE. Le flat-lay n'existe qu'en DOM : il n'y a aucun
 * fichier image de la tenue à partager. Le seul chemin sans backend est de la
 * redessiner sur un canvas, ce qui suppose que les visuels distants n'y
 * « tachent » pas le contexte. Mesuré avant d'écrire : le bucket
 * catalog-images répond `access-control-allow-origin: *`, donc un chargement
 * en crossOrigin="anonymous" laisse le canvas exportable.
 *
 * CE QUI PEUT ÉCHOUER MALGRÉ TOUT, et pourquoi tout est en repli silencieux :
 * une photo du dressing servie depuis un autre bucket, un en-tête CORS qui
 * change, un navigateur qui refuse toBlob, un réseau coupé. Aucun de ces cas
 * ne doit faire échouer le partage — le texte, lui, part toujours. La fonction
 * rend donc `null` plutôt que de lever.
 *
 * La grille est volontairement la plus simple qui soit : ce n'est pas une
 * seconde implémentation d'OutfitComposition, mais une planche carrée pour un
 * fil de discussion, où la composition sera vue en vignette.
 */

/** Côté de l'image produite, en pixels. Carré : c'est le format le mieux traité par les messageries en aperçu. */
const COTE = 1080;
const FOND = "#502634"; // --color-terracotta-deep (prune depuis le 10/12/2026), le fond de la card Tenue
const MARGE = 72;
/** La marge du bas, plus haute : elle porte le logo (13/11/2026, « logo plus gros »), et aucune pièce n'y entre. */
export const MARGE_BAS = 160;
const GOUTTIERE = 28;

/**
 * Découpe N pièces en une grille aussi carrée que possible.
 *
 * Extrait et exporté pour être testable hors ligne : c'est la seule partie de
 * ce module qui ne dépend ni du DOM ni du réseau, et la seule qui puisse être
 * fausse en silence — une grille mal calculée produit une image bancale sans
 * lever la moindre erreur.
 */
export function grillePour(nombre: number): { colonnes: number; lignes: number } {
  if (nombre <= 0) return { colonnes: 0, lignes: 0 };
  const colonnes = Math.ceil(Math.sqrt(nombre));
  return { colonnes, lignes: Math.ceil(nombre / colonnes) };
}

/** Case occupée par la i-ème pièce, en pixels, marges et gouttières comprises. */
export function caseDeLaPiece(
  index: number,
  nombre: number,
  cote = COTE
): { x: number; y: number; taille: number } {
  const { colonnes, lignes } = grillePour(nombre);
  // La zone des pièces : MARGE à gauche, à droite et en haut, MARGE_BAS en bas (le logo).
  const dispoL = cote - 2 * MARGE;
  const dispoH = cote - MARGE - MARGE_BAS;
  const taille = Math.min((dispoL - GOUTTIERE * (colonnes - 1)) / colonnes, (dispoH - GOUTTIERE * (lignes - 1)) / lignes);
  const col = index % colonnes;
  const ligne = Math.floor(index / colonnes);
  // Centrage du bloc réel dans la zone disponible : une dernière rangée
  // incomplète ne doit pas laisser l'image déséquilibrée à gauche.
  const largeurBloc = colonnes * taille + GOUTTIERE * (colonnes - 1);
  const hauteurBloc = lignes * taille + GOUTTIERE * (lignes - 1);
  const piecesDerniereLigne = nombre - (lignes - 1) * colonnes;
  const decalageLigne =
    ligne === lignes - 1 && piecesDerniereLigne < colonnes
      ? ((colonnes - piecesDerniereLigne) * (taille + GOUTTIERE)) / 2
      : 0;
  return {
    x: MARGE + (dispoL - largeurBloc) / 2 + decalageLigne + col * (taille + GOUTTIERE),
    y: MARGE + (dispoH - hauteurBloc) / 2 + ligne * (taille + GOUTTIERE),
    taille,
  };
}

/**
 * LE LOGO SUR CHAQUE IMAGE PARTAGÉE (13/11/2026, demandé : « que systématiquement tu affiches le logo Capsela lorsque on envoie la
 * photo »). Avant, une signature en texte (« Capsela » en italique, 27/09/2026, « ni logo ni slogan »). Désormais le logo « capsela. »
 * dans sa version claire, centré dans la marge du bas (MARGE_BAS) — aucune pièce n'y est jamais posée (caseDeLaPiece s'arrête au-dessus).
 * Agrandi le même jour (« logo plus gros ») : 76 px de haut sur 1 080, la marge du bas élargie d'autant.
 * Un logo qui ne se charge pas n'empêche rien : la signature en texte d'avant le remplace.
 */
export const SIGNATURE_IMAGE = "Capsela";
export const LOGO_IMAGE = "/brand/capsela-logo-claire.png";
/** Hauteur du logo dans l'image, en pixels : lisible en vignette dans une conversation, sans prendre la place de la tenue. */
export const HAUTEUR_LOGO = 76;

async function signer(ctx: CanvasRenderingContext2D) {
  const logo = await charge(LOGO_IMAGE);
  if (logo && logo.naturalHeight > 0) {
    const largeur = (logo.naturalWidth / logo.naturalHeight) * HAUTEUR_LOGO;
    ctx.drawImage(logo, (COTE - largeur) / 2, COTE - MARGE_BAS / 2 - HAUTEUR_LOGO / 2, largeur, HAUTEUR_LOGO);
    return;
  }
  const famille = getComputedStyle(document.documentElement).getPropertyValue("--font-bodoni").trim();
  const police = `italic 30px ${famille ? `${famille}, ` : ""}serif`;
  try {
    await document.fonts?.load(police, SIGNATURE_IMAGE);
  } catch {
    // Police non chargeable : la serif du système suffit.
  }
  ctx.font = police;
  ctx.fillStyle = "rgba(253, 245, 241, 0.7)"; // --color-on-terracotta (#fdf5f1, palette prune du 10/12/2026)
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(SIGNATURE_IMAGE, COTE / 2, COTE - MARGE_BAS / 2);
}

/** Charge une image en mode anonyme — seul mode qui laisse le canvas exportable. */
function charge(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resoudre) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resoudre(img);
    img.onerror = () => resoudre(null);
    img.src = url;
  });
}

/**
 * Compose la planche et rend un fichier PNG, ou `null` si quoi que ce soit
 * s'y oppose. Ne lève jamais : le partage du texte ne doit pas dépendre d'elle.
 */
export async function composeOutfitImage(urls: readonly string[]): Promise<File | null> {
  if (typeof document === "undefined" || urls.length === 0) return null;
  try {
    const images = (await Promise.all(urls.map(charge))).filter((i): i is HTMLImageElement => i !== null);
    if (images.length === 0) return null;

    const canvas = document.createElement("canvas");
    canvas.width = COTE;
    canvas.height = COTE;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = FOND;
    ctx.fillRect(0, 0, COTE, COTE);

    images.forEach((img, i) => {
      const { x, y, taille } = caseDeLaPiece(i, images.length);
      // "contain" : un vêtement n'est jamais déformé ni recadré.
      const echelle = Math.min(taille / img.naturalWidth, taille / img.naturalHeight);
      const l = img.naturalWidth * echelle;
      const h = img.naturalHeight * echelle;
      ctx.drawImage(img, x + (taille - l) / 2, y + (taille - h) / 2, l, h);
    });

    await signer(ctx);

    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
    if (!blob) return null;
    return new File([blob], "ma-tenue-du-jour.png", { type: "image/png" });
  } catch {
    // Canvas taché, réseau coupé, toBlob refusé : le texte part quand même.
    return null;
  }
}
