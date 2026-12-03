/*
 * LES RÉPONSES À « AS-TU ACHETÉ CETTE PIÈCE ? » (03/12/2026, QuestionAchat.tsx). Gardées sur l'appareil : la dernière réponse par pièce,
 * avec sa date. Elles ne servent à rien d'autre aujourd'hui qu'à garder la trace de ce que la personne a dit ; aucune règle de l'app
 * n'en dépend. Les lectures et écritures échouent en douceur (stockage indisponible : rien n'est gardé, l'app le confirme quand même).
 */

export type ReponseAchat = "oui" | "non";
export interface EntreeAchat {
  reponse: ReponseAchat;
  le: string;
}

export const CLE_REPONSES_ACHAT = "capsela.reponsesAchat";
/** Au plus tant de pièces gardées : les plus anciennes réponses partent d'abord. */
export const MAX_REPONSES_ACHAT = 200;

/** Ajoute (ou remplace) la réponse d'une pièce, en gardant les plus récentes. Pure. */
export function avecReponse(
  reponses: Record<string, EntreeAchat>,
  pieceId: number,
  reponse: ReponseAchat,
  le: string
): Record<string, EntreeAchat> {
  const suivantes = { ...reponses, [String(pieceId)]: { reponse, le } };
  const cles = Object.keys(suivantes).sort((a, b) => suivantes[b].le.localeCompare(suivantes[a].le));
  return Object.fromEntries(cles.slice(0, MAX_REPONSES_ACHAT).map((k) => [k, suivantes[k]]));
}

export function lireReponsesAchat(): Record<string, EntreeAchat> {
  try {
    const brut = localStorage.getItem(CLE_REPONSES_ACHAT);
    const r = brut ? (JSON.parse(brut) as unknown) : null;
    return r && typeof r === "object" && !Array.isArray(r) ? (r as Record<string, EntreeAchat>) : {};
  } catch {
    return {};
  }
}

export function noterReponseAchat(pieceId: number, reponse: ReponseAchat, maintenant: Date = new Date()): void {
  try {
    localStorage.setItem(CLE_REPONSES_ACHAT, JSON.stringify(avecReponse(lireReponsesAchat(), pieceId, reponse, maintenant.toISOString())));
  } catch {
    // Stockage indisponible : la réponse vaut pour ce moment-là seulement.
  }
}
