import type { HistoryEntry, Item } from "./types";

/*
 * « DE RETOUR APRÈS N JOURS » (17/11/2026, maquette « Capsela — Tenue du jour » : après « Porter cette tenue », « Ton pantalon droit est
 * de retour, pas porté depuis 44 jours. Ajouté à ton journal », seulement quand c'est vrai). Pur, testé.
 *
 * La donnée : le Journal (outfit_history), daté, et non `Item.worn` (un nombre de jours écrit au dernier port, qui ne vieillit pas).
 * Parmi les pièces de la tenue, celle dont le dernier port AVANT aujourd'hui est le plus ancien, s'il date d'au moins SEUIL_RETOUR_JOURS.
 * Une pièce jamais portée selon le Journal n'est pas « de retour » : on ne dit rien (aucune donnée inventée).
 */

/** À partir de combien de jours sans port une pièce est dite « de retour ». ARBITRAGE ÉDITORIAL du 17/11/2026, réversible. */
export const SEUIL_RETOUR_JOURS = 14;

const debutDuJour = (ts: number) => {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export function pieceDeRetour(
  pieces: readonly Pick<Item, "id" | "name">[],
  historique: readonly Pick<HistoryEntry, "ts" | "pieceIds">[],
  maintenant = Date.now()
): { piece: Pick<Item, "id" | "name">; jours: number } | null {
  const aujourdhui = debutDuJour(maintenant);
  let meilleure: { piece: Pick<Item, "id" | "name">; jours: number } | null = null;
  for (const p of pieces) {
    let dernier: number | null = null;
    for (const h of historique) {
      if (h.ts >= aujourdhui || !h.pieceIds.includes(p.id)) continue;
      if (dernier === null || h.ts > dernier) dernier = h.ts;
    }
    if (dernier === null) continue;
    const jours = Math.round((aujourdhui - debutDuJour(dernier)) / 86_400_000);
    if (jours >= SEUIL_RETOUR_JOURS && (!meilleure || jours > meilleure.jours)) meilleure = { piece: p, jours };
  }
  return meilleure;
}

/** Le message après « Porter cette tenue » : la pièce de retour s'il y en a une, puis le Journal. Sans genre grammatical deviné. */
export function messagePortee(retour: { piece: Pick<Item, "name">; jours: number } | null): string {
  return retour ? `${retour.piece.name} : de retour après ${retour.jours} jours. Tenue ajoutée à ton journal.` : "Tenue ajoutée à ton journal.";
}

/** La dernière tenue portée le jour de `maintenant` (le Journal), ou null. */
export function porteeLe<T extends Pick<HistoryEntry, "ts">>(historique: readonly T[], maintenant = Date.now()): T | null {
  const debut = debutDuJour(maintenant);
  const fin = debut + 86_400_000;
  let derniere: T | null = null;
  for (const h of historique) if (h.ts >= debut && h.ts < fin && (!derniere || h.ts > derniere.ts)) derniere = h;
  return derniere;
}

/** La clé d'une liste de pièces, sans ordre : deux tenues aux mêmes pièces ont la même. */
export const cleSlideIds = (ids: readonly number[]) => [...ids].sort((a, b) => a - b).join(",");

/**
 * LA TENUE DU JOUR EST-ELLE DÉJÀ PORTÉE ? (09/12/2026, brief « état du CTA Porter cette tenue » : l'état doit survivre à la navigation,
 * à la fermeture de l'app, se réinitialiser au changement de jour, et revenir à « Porter » pour une autre tenue). Pur, testé.
 *
 * La validation est associée à la DATE et à l'IDENTITÉ de la tenue (ses pièces) par le Journal lui-même : « Porter cette tenue » y écrit
 * une entrée datée, relue au démarrage (outfit_history). Une entrée de CE JOUR (heure locale) aux mêmes pièces dit que la tenue est portée ;
 * hier, ou une autre tenue, ne le dit pas. L'entrée peut compter une pièce de moins que la tenue affichée : le manteau montré à part dans
 * « Pour l'extérieur » n'est pas porté tant qu'on ne le choisit pas (`sauf` de wearOutfitToday).
 */
export function tenuePorteeLe(
  historique: readonly Pick<HistoryEntry, "ts" | "pieceIds">[],
  tenue: readonly number[],
  maintenant = Date.now(),
  sauf: readonly number[] = []
): boolean {
  if (!tenue.length) return false;
  const debut = debutDuJour(maintenant);
  const fin = debut + 86_400_000;
  const dans = new Set(tenue);
  const portees = cleSlideIds(tenue.filter((id) => !sauf.includes(id)));
  return historique.some((h) => {
    if (h.ts < debut || h.ts >= fin || !h.pieceIds.length || !h.pieceIds.every((id) => dans.has(id))) return false;
    // Exactement les pièces portées (sans celles mises à part), ou au plus une de moins quand l'écran ne les connaît pas (réouverture).
    return cleSlideIds(h.pieceIds) === portees || dans.size - new Set(h.pieceIds).size <= 1;
  });
}
