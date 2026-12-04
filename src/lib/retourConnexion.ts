/*
 * LE RETOUR DE CONNEXION REFUSÉ (04/12/2026, signalé : une arrivée sur
 * `capsela.app/?error=invalid_request&error_code=bad_oauth_state&error_description=OAuth+state+not+found+or+expired`,
 * sans aucun message ; demandé : afficher « la connexion n'a pas abouti, réessaie » et nettoyer l'URL).
 *
 * Quand Supabase refuse le retour de Google ou d'Apple (jeton de connexion expiré ou déjà utilisé, connexion annulée), il renvoie
 * vers l'adresse du site avec `error`, `error_code` et `error_description`, dans la requête ou dans le fragment. Personne ne les
 * lisait : la page d'accueil s'ouvrait, non connectée, l'erreur restait dans l'URL. Le lien « nouveau mot de passe » expiré a son
 * propre parcours (motDePasse.ts, lireRetourLien) : il n'est pas traité ici.
 *
 * Fonctions pures, testées ; l'appel vit dans auth.tsx. Jamais le message brut du serveur : il est en anglais et peut changer.
 */
import { PARAM_RECUPERATION } from "./motDePasse";

const PARAMS_ERREUR = ["error", "error_code", "error_description"];

function lireUrl(url: string): { u: URL; lire: (k: string) => string | null } | null {
  try {
    const u = new URL(url);
    const hash = new URLSearchParams(u.hash.replace(/^#/, ""));
    return { u, lire: (k) => u.searchParams.get(k) ?? hash.get(k) };
  } catch {
    return null;
  }
}

/** Le message à afficher pour un retour de connexion refusé ; null si l'URL n'en porte pas (ou si c'est un lien de mot de passe). */
export function lireErreurConnexion(url: string): string | null {
  const l = lireUrl(url);
  if (!l) return null;
  const { lire } = l;
  if (lire(PARAM_RECUPERATION) === "1" || lire("type") === "recovery") return null;
  const code = (lire("error_code") ?? "").toLowerCase();
  const erreur = (lire("error") ?? "").toLowerCase();
  if (!code && !erreur) return null;
  if (erreur === "access_denied" || code === "access_denied") return "La connexion a été annulée. Tu peux réessayer quand tu veux.";
  if (code === "bad_oauth_state" || code === "flow_state_expired" || code === "flow_state_not_found" || code === "bad_oauth_callback") {
    return "La connexion n'a pas abouti : la page de connexion a expiré. Réessaie, en un seul appui sur ton compte.";
  }
  return "La connexion n'a pas abouti. Réessaie dans un instant.";
}

/** L'URL sans les paramètres d'erreur (requête et fragment) ; les autres paramètres sont gardés. */
export function urlSansErreur(url: string): string {
  const l = lireUrl(url);
  if (!l) return url;
  const { u } = l;
  for (const k of PARAMS_ERREUR) u.searchParams.delete(k);
  const hash = new URLSearchParams(u.hash.replace(/^#/, ""));
  for (const k of PARAMS_ERREUR) hash.delete(k);
  const h = hash.toString();
  u.hash = h ? `#${h}` : "";
  return u.toString();
}
