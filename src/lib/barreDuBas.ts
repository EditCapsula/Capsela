import type { Screen } from "./types";

/** Écrans du tunnel accueil/auth/onboarding (pas de compte configuré) — la barre d'onglets n'y a pas de sens. */
export const NO_TABBAR_SCREENS: ReadonlySet<Screen> = new Set<Screen>(["welcome", "onboarding", "auth", "login", "profileSetup"]);
/**
 * Parcours guidés qui portent leur PROPRE action principale en pied d'écran
 * (23/09/2026, maquette « Planifier une tenue »). Ensemble distinct de
 * NO_TABBAR_SCREENS, qui dit autre chose : là il n'y a pas encore de compte,
 * ici il y en a un et la navigation existe — elle est seulement mise de côté
 * le temps du parcours.
 *
 * La raison est mesurable, pas esthétique : TabBar est en `absolute bottom-0
 * z-20` par-dessus le contenu, et ces écrans posent un bouton plein largeur
 * exactement à cet endroit. Les deux se superposeraient. Le retour se fait
 * par le chevron du bandeau, qui remonte les étapes une à une puis rend la
 * main à l'accueil.
 *
 * « add » rejoint l'ensemble le 27/09/2026 (refonte « Ajouter une pièce ») :
 * même raison, son « Ajouter au dressing » est désormais fixé en pied d'écran.
 */
export const FLOW_SCREENS: ReadonlySet<Screen> = new Set<Screen>(["planifier", "premium", "valise", "add", "importerTenue"]);

/** La barre du bas est-elle affichée sur cet écran ? (App.tsx la monte ; le « + » la suit, menuActions.ts.) */
export function barreDuBasVisible(screen: Screen): boolean {
  return !NO_TABBAR_SCREENS.has(screen) && !FLOW_SCREENS.has(screen);
}
