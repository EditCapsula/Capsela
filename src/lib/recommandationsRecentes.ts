import { FENETRE_JOURS, jourMoins, type RecommandationJour } from "./diversite";

/**
 * LES RECOMMANDATIONS DES DERNIERS JOURS, gardées sur l'appareil (01/10/2026).
 *
 * La diversification (diversite.ts) a besoin de savoir ce qui a été PROPOSÉ les
 * jours précédents. Ce que l'app garde déjà ne suffit pas : l'historique
 * (`outfit_history`) ne contient que les tenues PORTÉES et validées, les tenues
 * planifiées que celles que l'utilisatrice a planifiées, et la tenue de chaque
 * jour consulté ne vit qu'en mémoire (tenuesParJourRef), perdue au rechargement.
 *
 * Solution la plus légère : une petite table jour → tenue affichée, en
 * localStorage, rangée par compte, limitée aux jours utiles. Aucune table
 * serveur, aucun nouveau traitement de données personnelles : ce sont des
 * identifiants de pièces et une météo, sur l'appareil, effacés avec le compte
 * (donneesLocales.ts).
 */

export type TableRecommandations = Record<string, RecommandationJour>;

/** On garde cette fenêtre (plus large que la fenêtre de diversité, pour consulter plusieurs jours d'avance). */
const JOURS_GARDES = FENETRE_JOURS + 10;

export const cleRecommandations = (userId: string | null): string => `capsela.recommandees.${userId ?? "demo"}`;

/** Retire ce qui est plus vieux que la fenêtre utile avant `jourRef`, et ce qui est illisible. Pure. */
export function elaguer(table: TableRecommandations, jourRef: string): TableRecommandations {
  const plusAncien = jourMoins(jourRef, JOURS_GARDES);
  const out: TableRecommandations = {};
  for (const [jour, r] of Object.entries(table)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(jour) || jour < plusAncien) continue;
    if (!r || !Array.isArray(r.ids) || !r.ids.every((n) => typeof n === "number")) continue;
    out[jour] = { ids: r.ids, temp: typeof r.temp === "number" ? r.temp : null, label: typeof r.label === "string" ? r.label : null };
  }
  return out;
}

export function lireRecommandations(userId: string | null, jourRef: string): TableRecommandations {
  if (typeof window === "undefined") return {};
  try {
    const brut = window.localStorage.getItem(cleRecommandations(userId));
    return brut ? elaguer(JSON.parse(brut) as TableRecommandations, jourRef) : {};
  } catch {
    return {};
  }
}

/** Enregistre la tenue affichée ce jour-là. Défensif : le stockage peut manquer, rien ne doit alors échouer. */
export function ecrireRecommandation(userId: string | null, jour: string, r: RecommandationJour, jourRef: string): TableRecommandations {
  const table = elaguer({ ...lireRecommandations(userId, jourRef), [jour]: r }, jourRef);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(cleRecommandations(userId), JSON.stringify(table));
    } catch {
      // Stockage indisponible : la mémoire de la session suffit.
    }
  }
  return table;
}

/*
 * LA MÉMOIRE DES CARTES DE L'ACCUEIL (10/12/2026, demandé : « ajoute la mémoire des cartes de l'accueil »). Mesuré avant
 * (scripts/diversite-jours.audit.ts, 16 styles, 3 graines, sept jours de même météo) : la carte Quotidien reprenait une pièce
 * principale de la veille 69 % des jours, parce que seule la tenue du jour était gardée ; avec la mémoire de chaque carte, 6 %, et 4
 * cartes vides au lieu de 50. DÉMONTRÉ dans ce scénario seulement (capsule d'hiver, dressing vide). Même rangement que la tenue du
 * jour : jour → carte → tenue, sur l'appareil, élagué, effacé avec le compte.
 */
export type TableCartes = Record<string, Record<string, RecommandationJour>>;

export const cleCartes = (userId: string | null): string => `capsela.recommandeesCartes.${userId ?? "demo"}`;

/** Élague jour par jour, carte par carte, avec la même règle que la tenue du jour. Pure. */
export function elaguerCartes(table: TableCartes, jourRef: string): TableCartes {
  const out: TableCartes = {};
  for (const [jour, cartes] of Object.entries(table ?? {})) {
    if (!cartes || typeof cartes !== "object") continue;
    const gardees: Record<string, RecommandationJour> = {};
    for (const [carte, r] of Object.entries(cartes)) {
      const e = elaguer({ [jour]: r }, jourRef)[jour];
      if (e) gardees[carte] = e;
    }
    if (Object.keys(gardees).length) out[jour] = gardees;
  }
  return out;
}

export function lireCartes(userId: string | null, jourRef: string): TableCartes {
  if (typeof window === "undefined") return {};
  try {
    const brut = window.localStorage.getItem(cleCartes(userId));
    return brut ? elaguerCartes(JSON.parse(brut) as TableCartes, jourRef) : {};
  } catch {
    return {};
  }
}

/** Enregistre les cartes affichées ce jour-là (remplace celles du jour). Défensif, comme ecrireRecommandation. */
export function ecrireCartes(userId: string | null, jour: string, cartes: Record<string, RecommandationJour>, jourRef: string): TableCartes {
  const table = elaguerCartes({ ...lireCartes(userId, jourRef), [jour]: cartes }, jourRef);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(cleCartes(userId), JSON.stringify(table));
    } catch {
      // Stockage indisponible : la mémoire de la session suffit.
    }
  }
  return table;
}

/** Les cartes de la même slide les cinq jours précédents, à l'écart de leur jour : ce que la carte d'aujourd'hui évitera de reproposer. Pure. */
export function recentsDeLaCarte(table: TableCartes, jour: string, carte: string): { ecart: number; ids: number[]; temp: number | null; label: string | null }[] {
  const out: { ecart: number; ids: number[]; temp: number | null; label: string | null }[] = [];
  for (let ecart = 1; ecart <= FENETRE_JOURS; ecart++) {
    const r = table[jourMoins(jour, ecart)]?.[carte];
    if (r?.ids.length) out.push({ ecart, ids: [...r.ids], temp: r.temp, label: r.label });
  }
  return out;
}
