import type { ChoixPullNoel, CleAmbiance, CleOccasionFete } from "./editionFetes";

/**
 * LES CHOIX DE L'ÉDITION FÊTES, gardés sur l'appareil (10/12/2026, editionFetes.ts) : l'occasion, l'ambiance et la réponse au pull de
 * Noël, retrouvées en revenant sur la page. Rien sur un serveur ; effacés avec le compte (donneesLocales.ts).
 */
export interface ChoixFetes {
  occasion: CleOccasionFete;
  ambiance: CleAmbiance | null;
  pull: ChoixPullNoel | null;
}

export const CHOIX_FETES_PAR_DEFAUT: ChoixFetes = { occasion: "repas_noel", ambiance: null, pull: null };

export const cleChoixFetes = (userId: string | null): string => `capsela.choixFetes.${userId ?? "demo"}`;

const OCCASIONS = ["repas_noel", "nouvel_an", "soiree_fetes", "brunch"];
const AMBIANCES = ["elegance", "festive", "noel"];
const PULLS = ["sans", "discret", "a_fond"];

/** Relit une valeur gardée : tout ce qui est illisible reprend sa valeur par défaut. Pure. */
export function lireChoix(brut: unknown): ChoixFetes {
  const o = (brut && typeof brut === "object" ? brut : {}) as Record<string, unknown>;
  return {
    occasion: OCCASIONS.includes(o.occasion as string) ? (o.occasion as CleOccasionFete) : CHOIX_FETES_PAR_DEFAUT.occasion,
    ambiance: AMBIANCES.includes(o.ambiance as string) ? (o.ambiance as CleAmbiance) : null,
    pull: PULLS.includes(o.pull as string) ? (o.pull as ChoixPullNoel) : null,
  };
}

export function lireChoixFetes(userId: string | null): ChoixFetes {
  if (typeof window === "undefined") return CHOIX_FETES_PAR_DEFAUT;
  try {
    const brut = window.localStorage.getItem(cleChoixFetes(userId));
    return brut ? lireChoix(JSON.parse(brut)) : CHOIX_FETES_PAR_DEFAUT;
  } catch {
    return CHOIX_FETES_PAR_DEFAUT;
  }
}

export function ecrireChoixFetes(userId: string | null, c: ChoixFetes): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(cleChoixFetes(userId), JSON.stringify(c));
  } catch {
    // Stockage indisponible : les choix valent pour la visite.
  }
}
