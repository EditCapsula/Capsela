/**
 * LES ACTUALITÉS DE CAPSELA (22/12/2026, demandé : « il n'y a pas un moyen plus simple pour envoyer des notifications ? »).
 *
 * Des messages écrits par la propriétaire dans la console Firebase et envoyés par Google (Firebase Cloud Messaging) : contrairement
 * aux notifications locales (notifications.ts), ils partent sans nouveau build. Android d'abord ; iOS demandera la clé Apple et le SDK
 * Firebase (docs/notifications-a-distance.md).
 *
 * SEULEMENT AVEC UN ACCORD. L'accord aux notifications de la tenue du jour ne vaut pas accord à des messages d'information : la question
 * est posée une fois (DemandeActualites), et le choix se change dans Réglages › Notifications. Tant que la réponse n'est pas oui, le
 * téléphone n'a aucun identifiant chez Google : la création automatique est coupée (AndroidManifest.xml), `register` la lance,
 * `unregister` efface l'identifiant.
 *
 * `NEXT_PUBLIC_ACTUALITES` = « 1 » : posée par le build Android quand la configuration Firebase est présente
 * (android-construire.yml). Sans elle, appeler le module arrêterait l'app : rien n'est appelé, rien n'est affiché.
 */
import { Capacitor } from "@capacitor/core";
import type { Screen } from "./types";

export function actualitesDisponiblesIci(): boolean {
  return process.env.NEXT_PUBLIC_ACTUALITES === "1" && Capacitor.getPlatform() === "android";
}

/** Le canal Android des actualités, que la personne peut aussi couper dans les réglages du téléphone (même identifiant au manifeste). */
const CANAL = "actualites";

/**
 * L'écran qu'ouvre un message : la donnée personnalisée `ecran` saisie dans la console. Seulement ces écrans, qui s'ouvrent sans
 * contexte ; toute autre valeur, ou aucune : l'accueil.
 */
const ECRANS: Record<string, Screen> = {
  accueil: "home",
  dressing: "wardrobe",
  capsule: "capsule",
  planifier: "planifier",
  tenue: "tenues",
  fetes: "fetes",
  premium: "premium",
};
export function ecranDuMessage(donnees: unknown): Screen {
  const v = donnees && typeof donnees === "object" ? (donnees as Record<string, unknown>).ecran : null;
  return typeof v === "string" && Object.hasOwn(ECRANS, v) ? ECRANS[v] : "home";
}

/** Faut-il poser la question ? Une seule fois, et seulement à qui reçoit déjà des notifications de Capsela. Pure, testée. */
export function demanderLesActualites(p: { disponible: boolean; choix: boolean | undefined; autorisee: boolean; accueilDecouvert: boolean }): boolean {
  return p.disponible && p.choix === undefined && p.autorisee && p.accueilDecouvert;
}

export type EtatActualites = "actives" | "coupees" | "refusee" | "indisponible";

/**
 * Met le téléphone en accord avec le choix. `demander` : peut-on afficher la demande d'autorisation du téléphone (la personne vient de
 * dire oui) ? Sans réponse (`undefined`) : rien. Ne jette jamais.
 */
export async function synchroniserActualites(choix: boolean | undefined, demander: boolean): Promise<EtatActualites> {
  if (!actualitesDisponiblesIci() || choix === undefined) return "indisponible";
  try {
    const { PushNotifications } = await import("@capacitor/push-notifications");
    if (!choix) {
      await PushNotifications.unregister();
      return "coupees";
    }
    let permission = (await PushNotifications.checkPermissions())?.receive;
    if (permission !== "granted" && demander) permission = (await PushNotifications.requestPermissions())?.receive;
    if (permission !== "granted") return "refusee";
    await PushNotifications.createChannel({ id: CANAL, name: "Les actus Capsela", importance: 3 });
    await PushNotifications.register();
    return "actives";
  } catch (e) {
    console.warn("[actualites] réglage impossible", e);
    return "indisponible";
  }
}

/** Écoute le toucher d'un message ; rend de quoi arrêter l'écoute. Un toucher qui LANCE l'app est gardé jusqu'à l'écoute. */
export function ecouterToucherActualite(ouvrir: (ecran: Screen) => void): () => void {
  if (!actualitesDisponiblesIci()) return () => {};
  let fini = false;
  let retirer: (() => void) | null = null;
  void import("@capacitor/push-notifications")
    .then(({ PushNotifications }) => PushNotifications.addListener("pushNotificationActionPerformed", (a) => ouvrir(ecranDuMessage(a?.notification?.data))))
    .then((h) => {
      if (fini) void h.remove();
      else retirer = () => void h.remove();
    })
    .catch((e) => console.warn("[actualites] écoute du toucher impossible", e));
  return () => {
    fini = true;
    retirer?.();
  };
}
