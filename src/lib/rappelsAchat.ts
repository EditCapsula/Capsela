/*
 * LE RAPPEL « AS-TU ACHETÉ CETTE PIÈCE ? » (06/12/2026, demandé : « il faut temporiser à 2 jours cette alerte, et afficher la photo sur
 * laquelle l'utilisateur a cliqué pour le lui rappeler »). Le clic sur « Acheter » note un rappel sur l'appareil ; la question ne
 * revient que DEUX JOURS plus tard, à l'ouverture de l'app, avec la photo de la pièce. Une pièce, un rappel (le dernier clic compte) ;
 * une réponse donnée après le clic l'éteint. Fonctions pures, testées ; le stockage échoue en douceur.
 */
import type { EntreeAchat } from "./reponsesAchat";

export const DELAI_RAPPEL_ACHAT_MS = 2 * 24 * 60 * 60 * 1000;
export const CLE_RAPPELS_ACHAT = "capsela.rappelsAchat";
const MAX_RAPPELS = 50;

export interface RappelAchat {
  id: number;
  nom: string;
  /** La photo sur laquelle la personne a cliqué ; null sans image. */
  image: string | null;
  /** Le clic (ISO). */
  le: string;
}

/** Ajoute le rappel d'une pièce (remplace celui d'avant pour la même pièce), en gardant les plus récents. Pure. */
export function avecRappel(rappels: readonly RappelAchat[], r: RappelAchat): RappelAchat[] {
  return [r, ...rappels.filter((x) => x.id !== r.id)].slice(0, MAX_RAPPELS);
}

export const sansRappel = (rappels: readonly RappelAchat[], id: number): RappelAchat[] => rappels.filter((x) => x.id !== id);

/** Le rappel à poser maintenant : le plus ancien dont le délai est passé et qui n'a pas reçu de réponse depuis le clic. Pure. */
export function rappelEchu(rappels: readonly RappelAchat[], maintenant: Date, reponses: Record<string, EntreeAchat>): RappelAchat | null {
  const echus = rappels
    .filter((r) => maintenant.getTime() - new Date(r.le).getTime() >= DELAI_RAPPEL_ACHAT_MS)
    .filter((r) => !(reponses[String(r.id)] && reponses[String(r.id)].le >= r.le))
    .sort((a, b) => a.le.localeCompare(b.le));
  return echus[0] ?? null;
}

export function lireRappelsAchat(): RappelAchat[] {
  try {
    const brut = localStorage.getItem(CLE_RAPPELS_ACHAT);
    const l = brut ? (JSON.parse(brut) as unknown) : null;
    return Array.isArray(l) ? l.filter((r): r is RappelAchat => !!r && typeof r.id === "number" && typeof r.le === "string") : [];
  } catch {
    return [];
  }
}

export function ecrireRappelsAchat(rappels: readonly RappelAchat[]): void {
  try {
    localStorage.setItem(CLE_RAPPELS_ACHAT, JSON.stringify(rappels));
  } catch {
    // Stockage indisponible : pas de rappel, rien d'autre ne change.
  }
}
