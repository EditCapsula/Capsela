/*
 * LES MESSAGES D'ERREUR DU DRESSING (11/12/2026, demandé par la propriétaire : « il faut aussi revoir les erreurs », après la capture du
 * bandeau « insertDressingItem : {"code":"23514",…} »). Le bandeau rouge était un diagnostic temporaire (22/08/2026) qui montrait l'erreur
 * Supabase brute à l'écran. La cause technique reste dans la console ; l'écran dit ce qui n'a pas marché, en clair, et quoi faire.
 * Pure, testée.
 */

/** Ce que l'action voulait faire, d'après le nom de l'appel qui a échoué. */
const ACTIONS: [RegExp, string][] = [
  [/^insertDressingItem|^uploadDressingPhoto/, "Ta pièce n'a pas pu être ajoutée."],
  [/^updateDressingItemWorn/, "Ce que tu as porté n'a pas pu être enregistré."],
  [/^updateDressingItem/, "Ta modification n'a pas pu être enregistrée."],
  [/^deleteDressingItem/, "Ta pièce n'a pas pu être supprimée."],
  [/^deleteDressingPhotos/, "Une ancienne photo n'a pas pu être supprimée."],
  [/^(insert|update)SavedLook/, "Ton look n'a pas pu être enregistré."],
  [/^deleteSavedLook/, "Ton look n'a pas pu être supprimé."],
  [/^insertOutfitHistoryEntry/, "Ta tenue n'a pas pu être ajoutée à ton historique."],
  [/^deleteOutfitHistoryAt/, "Ta tenue n'a pas pu être retirée de ton historique."],
  [/^fetch/, "Tes données n'ont pas pu être chargées."],
];

/** L'erreur vient-elle du réseau (pas de connexion, serveur injoignable) ? Les libellés de Chrome, Safari et Firefox. */
export function estErreurReseau(err: unknown): boolean {
  const m = err instanceof Error ? err.message : typeof err === "string" ? err : (err as { message?: unknown } | null)?.message;
  return typeof m === "string" && /failed to fetch|load failed|networkerror|network request failed|fetch failed/i.test(m);
}

/** Le message montré à l'écran pour un appel du dressing qui a échoué : l'action, puis quoi faire. */
export function messageErreurDressing(contexte: string, err: unknown): string {
  const action = ACTIONS.find(([re]) => re.test(contexte))?.[1] ?? "Une action n'a pas pu aboutir.";
  return estErreurReseau(err) ? `${action} Vérifie ta connexion, puis réessaie.` : `${action} Réessaie dans un instant.`;
}
