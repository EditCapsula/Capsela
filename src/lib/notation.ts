/*
 * NOTER CAPSELA (04/12/2026, demandé en captures : « un système de notation qui redirige vers le store »). Depuis Préférences › Aide &
 * Support : cinq étoiles, puis la fiche de l'app dans le store de la plateforme.
 *
 * Toute note mène au store, quelle qu'elle soit : n'y envoyer que les notes hautes (« filtrer les avis ») est contraire aux règles de
 * Google Play et de l'App Store. Les étoiles choisies dans l'app ne sont ni enregistrées ni envoyées : c'est dans le store que l'avis se
 * donne.
 *
 * L'adresse : Google Play, connue par l'identifiant de l'app ; App Store, celle de la fiche enregistrée dans Administration › Versions
 * (versions_app.url), avec `action=write-review` pour ouvrir directement l'écran d'avis. Sans elle, pas de lien sur iPhone.
 */
import { URL_GOOGLE_PLAY, type PlateformeStore } from "./miseAJour";

export function urlNotation(plateforme: PlateformeStore | null, ficheIos: string | null | undefined): string | null {
  if (plateforme === "android") return URL_GOOGLE_PLAY;
  if (plateforme === "ios" && ficheIos && /^https:\/\/apps\.apple\.com\//.test(ficheIos)) {
    const u = new URL(ficheIos);
    u.searchParams.set("action", "write-review");
    return u.toString();
  }
  return null;
}
