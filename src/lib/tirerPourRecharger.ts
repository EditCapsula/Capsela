/**
 * TIRER POUR RECHARGER (05/12/2026, demandé sur l'écran des notifications). Le doigt qui descend depuis le haut de la liste tire
 * l'indicateur avec une résistance (la moitié du geste, plafonnée) ; relâché au-delà du seuil, l'écran se recharge. Fonctions pures,
 * testées ; le geste lui-même est dans components/TirerPourRecharger.tsx.
 */
export const SEUIL_TIRAGE = 64;
const TIRAGE_MAX = SEUIL_TIRAGE * 1.5;

/** La hauteur de l'indicateur pour un doigt descendu de `deplacement` pixels : 0 vers le haut, la moitié ensuite, plafonnée. */
export function hauteurTiree(deplacement: number): number {
  return deplacement <= 0 ? 0 : Math.min(TIRAGE_MAX, Math.round(deplacement / 2));
}

/** Relâché à cette hauteur, l'écran se recharge-t-il ? */
export const tirageSuffisant = (hauteur: number) => hauteur >= SEUIL_TIRAGE;
