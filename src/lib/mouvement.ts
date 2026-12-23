/**
 * LE MOUVEMENT DANS COMPOSER (23/12/2026, demandé : « ajouter sur l'application des animations dynamiques » ; démo essayée puis « intègre
 * les trois animations dans l'app »). Les réglages et les décisions du geste, purs et testés ; ce qui touche à l'écran est dans
 * components/useMouvementPlanche.ts.
 *
 * Trois limites tenues partout : des mouvements courts, sans rebond ni boucle ; rien si l'appareil demande moins d'animations ; jamais
 * d'attente, l'état change tout de suite et l'animation ne fait que l'accompagner.
 */
export const COURBE = "cubic-bezier(.22,.8,.3,1)";
export const DUREE = { glisse: 300, retour: 220, sortie: 130, pose: 260, ecartPose: 42, chiffre: 240, soulever: 380 } as const;

/** Le geste a-t-il pris une direction ? « glisse » : la pièce suit le doigt ; « defile » : la page défile ; null : trop tôt pour le dire. */
export function sensDuGeste(dx: number, dy: number, seuil = 8): "glisse" | "defile" | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < seuil) return null;
  return Math.abs(dx) > Math.abs(dy) ? "glisse" : "defile";
}

/**
 * Au lâcher : la pièce suivante (1, le doigt est allé à gauche), la précédente (-1), ou aucune (0, elle revient à sa place). Un geste
 * assez long (16 % de la planche), ou court mais vif.
 */
export function changementAuLacher(dx: number, duree: number, largeur: number): 1 | -1 | 0 {
  const long = Math.abs(dx) > largeur * 0.16;
  const vif = Math.abs(dx) > 24 && Math.abs(dx) / Math.max(1, duree) > 0.45;
  if (!long && !vif) return 0;
  return dx < 0 ? 1 : -1;
}

/** L'opacité d'une pièce qui s'éloigne, puis de celle qui arrive, pour un déplacement donné. */
export const opaciteSortante = (dx: number, course: number): number => 1 - Math.min(0.5, Math.abs(dx) / course);

/** L'ordre de pose d'« Autre tenue » : de haut en bas, puis de gauche à droite. */
export function ordreDePose<T extends { haut: number; gauche: number }>(pieces: readonly T[]): T[] {
  return [...pieces].sort((a, b) => a.haut - b.haut || a.gauche - b.gauche);
}

export const mouvementReduit = (): boolean => typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
