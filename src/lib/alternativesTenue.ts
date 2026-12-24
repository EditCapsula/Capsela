import { clePrincipale, cleSocle, piecesPrincipales, soclesVus, varieSubstantiellement } from "./logic";
import type { Item } from "./types";

/*
 * LES AUTRES TENUES D'UN MOMENT PLANIFIÉ (20/10/2026, signalé : des idées presque identiques — même robe, mêmes mocassins, même sac, un
 * accessoire en plus — et « Voir d'autres idées » toujours affiché, même quand il n'y en a plus).
 *
 * Une idée n'est retenue que si elle est une AUTRE tenue que toutes celles déjà montrées — la proposition actuelle, les idées de cette
 * série et celles des séries précédentes — au sens du moteur (`varieSubstantiellement` : un autre socle, ou au moins deux pièces
 * principales changées). Un accessoire de plus ne fait pas une nouvelle idée. Le moteur compose ; ce module ne fait que trier.
 *
 * `epuise` : la série n'a pas trouvé ses `n` idées en `essais` tirages — le dressing n'en a plus d'assez différentes. L'écran retire
 * alors « Voir d'autres idées » au lieu de le laisser promettre ce qu'il ne trouvera pas.
 */
export function autresIdees(
  tirer: () => number[] | null,
  dejaVues: readonly number[][],
  pool: Item[],
  n = 3,
  essais = 80
): { idees: number[][]; epuise: boolean } {
  const vues = [...dejaVues];
  const idees: number[][] = [];
  for (let i = 0; i < essais && idees.length < n; i++) {
    const ids = tirer();
    if (!ids?.length) continue;
    if (!vues.every((v) => varieSubstantiellement(v, ids, pool))) continue;
    vues.push(ids);
    idees.push(ids);
  }
  return { idees, epuise: idees.length < n };
}

/**
 * LA TENUE LA PLUS DIFFÉRENTE (23/12/2026, signalé en capture : « Autre tenue » sur une carte de l'accueil rendait la même robe, les mêmes
 * mocassins et une autre veste ; « sachant qu'elle devient payante au-delà de 2, il faut plus de diversité, en respectant les règles »).
 *
 * Les cartes de l'accueil prenaient, parmi les tirages du moteur, la tenue la plus GARNIE ; la page Tenue exige un autre socle depuis le
 * 01/11/2026. Même exigence ici, et l'ordre de choix devient, parmi des tenues toutes composées par le moteur :
 *   1. un socle jamais vu ces derniers jours, puis au moins une tenue jamais vue (la même robe, d'autres chaussures) ;
 *   2. un autre socle que les autres tenues à l'écran (deux cartes ne montrent la même robe que faute de mieux) ;
 *   3. le moins de pièces principales reprises de la tenue quittée — chaussures et vestes comprises ;
 *   4. la plus garnie, comme avant.
 *
 * `courante` vide : un premier tirage, rien à quitter. Null : aucune tenue vraiment différente parmi ces tirages.
 */
export function plusDifferente(
  candidats: readonly number[][],
  p: { courante: readonly number[]; aLecran: readonly number[][]; vues: ReadonlySet<string>; pool: Item[] }
): { ids: number[]; inedite: boolean; reprises: number } | null {
  const socles = soclesVus(p.vues, p.pool);
  const quittees = new Set(piecesPrincipales([...p.courante], p.pool));
  const clesEcran = new Set(p.aLecran.map((ids) => clePrincipale(ids, p.pool)));
  const notes = candidats
    .filter((ids) => ids.length > 0 && !clesEcran.has(clePrincipale(ids, p.pool)) && varieSubstantiellement([...p.courante], ids, p.pool))
    .map((ids, rang) => ({
      ids,
      rang,
      inedite: !p.vues.has(clePrincipale(ids, p.pool)) && !socles.has(cleSocle(ids, p.pool)),
      jamaisVue: !p.vues.has(clePrincipale(ids, p.pool)),
      socleSeul: p.aLecran.every((autre) => varieSubstantiellement(autre, ids, p.pool)),
      reprises: piecesPrincipales(ids, p.pool).filter((id) => quittees.has(id)).length,
    }));
  notes.sort(
    (a, b) => Number(b.inedite) - Number(a.inedite) || Number(b.jamaisVue) - Number(a.jamaisVue) || Number(b.socleSeul) - Number(a.socleSeul) || a.reprises - b.reprises || b.ids.length - a.ids.length || a.rang - b.rang
  );
  const m = notes[0];
  return m ? { ids: m.ids, inedite: m.inedite, reprises: m.reprises } : null;
}
