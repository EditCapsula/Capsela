import { notifMiseAJour } from "./centreNotifications";
import { lireVersionPubliee, miseAJourDisponible, numeroInstalle, plateformeStore, urlStore } from "./miseAJour";
import { noterNotifications } from "./notificationsStore";

/**
 * UNE MISE À JOUR DANS LE STORE DEVIENT UNE NOTIFICATION (17/11/2026, miseAJour.ts) — une par version, ouvrant la fiche du store. Dans
 * l'app seulement ; sans donnée (avant la migration 0065), rien. Appelé au lancement (App.tsx) et quand on tire l'écran des
 * notifications pour le recharger (05/12/2026) : la même version notée deux fois ne fait rien (sa clé d'événement).
 */
export async function noterMiseAJourDisponible(): Promise<void> {
  const plateforme = plateformeStore();
  if (!plateforme) return;
  const publiee = await lireVersionPubliee(plateforme);
  if (!publiee || !miseAJourDisponible(numeroInstalle(), publiee)) return;
  const url = urlStore(plateforme, publiee.url);
  if (url) noterNotifications([notifMiseAJour(plateforme, publiee.version, url, publiee.numero)]);
}
