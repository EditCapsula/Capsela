/**
 * L'ILLUSTRATION D'UNE PIÈCE SANS PHOTO (22/12/2026, choisi par la propriétaire : « Afficher le catalogue »). Une pièce du dressing ajoutée
 * sans photo se montrait en aplat de sa couleur. Elle prend désormais le visuel de la pièce du catalogue la plus proche, avec la mention
 * « Illustration » dans le Dressing et sur sa fiche ; sans visuel assez proche, la silhouette de sa catégorie dans sa couleur.
 *
 * RIEN N'EST ENREGISTRÉ : l'illustration est calculée à l'affichage (store.tsx) et n'est jamais une photo de la pièce — ni proposée comme
 * telle dans le formulaire (startEditItem), ni envoyée en base (itemToRow ne la connaît pas). Le moteur ne la lit pas.
 *
 * « Assez proche » se lit sur ce que la pièce DÉCLARE :
 * - obligatoires : même catégorie, même type (chemise, escarpins, cabas…), couleur voisine, catalogue du genre du profil ;
 * - un motif, une longueur, des manches ou une matière très visible (cuir, denim, velours) qui se contredisent : écartée. Un motif du
 *   catalogue que la pièce ne déclare pas l'écarte aussi : montrer des fleurs sur une jupe qui n'en a peut-être pas serait inventer ;
 * - jamais la photo d'un produit partenaire : ce serait montrer un article précis d'une marque à la place du sien.
 */
import type { CatalogItem } from "./catalog";
import type { Item } from "./types";

/** Écart de couleur au plus (CIE76, sur 100) : beige et camel se distinguent, deux beiges voisins non. ARBITRAGE ÉDITORIAL. */
const ECART_MAX = 14;

const MATIERES_VISIBLES: readonly string[] = ["Cuir", "Daim", "Denim", "Velours"];
const NOEL = /no[eë]l/i;

function lab(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? "");
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const f = (v: number) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

export function ecartCouleur(a: string, b: string): number {
  const x = lab(a), y = lab(b);
  return x && y ? Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) : Infinity;
}

const typeDe = (it: Item): string | undefined =>
  it.cat === "chaussures" ? it.shoeType : it.cat === "sac" ? it.sacType : it.cat === "bijou" ? it.bijouType : it.cat === "accessoire" ? it.accessoireType : it.subtype;

const urlDe = (it: Item): string | null =>
  it.photoUrl || it.affiliateImageUrl || it.imageStatus !== "ready" || !it.imageUrl ? null : (it.imageHeroUrl ?? it.imageUrl);

const seContredisent = (a: string | undefined, b: string | undefined) => Boolean(a && b && a !== b);
const matiereVisible = (it: Item) => (it.matiere && MATIERES_VISIBLES.includes(it.matiere) ? it.matiere : null);

/** Le visuel du catalogue le plus proche, ou null. Pure, testée. */
export function illustrationDe(piece: Item, catalogue: readonly CatalogItem[], genre: string | null | undefined): string | null {
  const type = typeDe(piece);
  if (!type) return null;
  let choix: { url: string; note: number; id: number } | null = null;
  for (const c of catalogue) {
    if (c.cat !== piece.cat || typeDe(c) !== type) continue;
    if (genre && c.genre !== "unisexe" && c.genre !== genre) continue;
    const url = urlDe(c);
    if (!url) continue;
    if ((c.motif ?? "uni") !== (piece.motif ?? "uni")) continue;
    if (seContredisent(piece.longueur, c.longueur) || seContredisent(piece.manches, c.manches) || seContredisent(piece.couche, c.couche)) continue;
    if (piece.matiere && matiereVisible(piece) !== matiereVisible(c)) continue;
    if (NOEL.test(c.name) !== NOEL.test(piece.name)) continue;
    const ecart = ecartCouleur(piece.hex, c.hex);
    if (ecart > ECART_MAX) continue;
    // Plus la note est basse, plus la pièce est proche : la couleur d'abord, puis la coupe et la matière déclarées.
    const note = ecart + (piece.coupe && c.coupe !== piece.coupe ? 6 : 0) + (piece.matiere && c.matiere !== piece.matiere ? 4 : 0);
    if (!choix || note < choix.note || (note === choix.note && c.id < choix.id)) choix = { url, note, id: c.id };
  }
  return choix?.url ?? null;
}

/** Une pièce du dressing a-t-elle besoin d'une illustration ? */
const sansVisuel = (it: Item) => !it.photoUrl && !it.affiliateImageUrl && !(it.imageUrl && it.imageStatus === "ready");

/** Le dressing, ses pièces sans visuel illustrées. Rend la liste reçue quand rien ne change : les calculs qui en dépendent ne repartent pas. */
export function avecIllustrations(items: Item[], catalogue: readonly CatalogItem[], genre: string | null | undefined): Item[] {
  let change = false;
  const out = items.map((it) => {
    const url = sansVisuel(it) ? (illustrationDe(it, catalogue, genre) ?? undefined) : undefined;
    if (url === it.illustrationUrl) return it;
    change = true;
    return { ...it, illustrationUrl: url };
  });
  return change ? out : items;
}
