import { dessinSilhouette } from "@/lib/silhouetteFlatLay";
import type { Item } from "@/lib/types";

/**
 * LA SILHOUETTE D'UNE PIÈCE SANS PHOTO, DANS SA COULEUR (22/12/2026, illustrations.ts) : le repli quand le catalogue n'a rien d'assez proche.
 * Le dessin de la catégorie sert de masque à la couleur. Une catégorie sans dessin (bijoux, accessoires) : null, l'appelant garde son repli.
 */
export default function SilhouettePiece({ piece, homme }: { piece: Item; homme: boolean }) {
  const dessin = dessinSilhouette(piece.cat, { homme, sacType: piece.sacType });
  if (!dessin) return null;
  const masque = `url(${dessin.src}) center / contain no-repeat`;
  return <span aria-hidden="true" className="block w-full h-full" style={{ background: piece.hex, mask: masque, WebkitMask: masque }} />;
}
