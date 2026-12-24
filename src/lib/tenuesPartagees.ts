import type { DateContext, OccasionKey, WorkMode } from "./types";

/**
 * LA MÊME TENUE D'UN ÉCRAN À L'AUTRE (24/12/2026, demandé : « d'un écran à l'autre les tenues pour la même occasion, la même journée, le
 * même lieu, pour un même profil doivent se correspondre »).
 *
 * Chaque écran tirait la sienne : la tenue du jour, la carte de l'accueil, la page Tenue d'un autre jour et la proposition de Planifier
 * pouvaient différer pour un même mardi au bureau. Désormais, la première tenue composée pour un CONTEXTE est rangée ici, et les autres
 * écrans la rendent au lieu d'en tirer une. « Autre tenue » et « Remplacer » la changent partout, puisqu'ils la rangent à leur tour.
 *
 * Le contexte : le jour, l'occasion (et ce qui change ce que le moteur compose : le mode de travail au travail, le type de rendez-vous
 * pour un rendez-vous), la ville. Le profil est vérifié à part (`empreinte`) : changer de style ou de genre ne rend pas l'ancienne tenue.
 *
 * Ce qui n'y entre pas : une tenue composée avec un critère de plus (envie, « Uniquement mon dressing », plusieurs occasions), une
 * tenue d'édition fêtes, un look de valise, un style exploré, une tenue déjà planifiée — et Composer, qui n'a ni jour ni occasion.
 *
 * Sur l'appareil seulement, par compte, comme les tenues gardées du jour ; effacé avec le compte (donneesLocales.ts).
 */
export interface TenuePartagee {
  ids: number[];
  empreinte: string;
}
export type TablePartagees = Record<string, TenuePartagee>;

export const clePartagees = (userId: string | null): string => `capsela.tenuesPartagees.${userId ?? "demo"}`;

/** Une ville écrite de deux façons (« Paris », « paris, France ») est la même. */
export const villeSimple = (ville: string): string =>
  ville
    .split(",")[0]
    .replace(/~defaut$/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

export interface ContextePartage {
  /** AAAA-MM-JJ. */
  jour: string;
  occasion: OccasionKey;
  workMode: WorkMode;
  dateContext: DateContext;
  ville: string;
}

export function cleDuContexte(c: ContextePartage): string {
  const precision = c.occasion === "travail_formel" ? c.workMode : c.occasion === "date" ? c.dateContext : "";
  return [c.jour, c.occasion, precision, villeSimple(c.ville)].join("|");
}

/** Ce qui, dans le profil, change les tenues composées. */
export const empreinteDuProfil = (p: { gender: string | null; styles: readonly string[]; morphology: string | null }): string =>
  [p.gender ?? "", [...p.styles].sort().join("."), p.morphology ?? ""].join("|");

const estIds = (v: unknown): v is number[] => Array.isArray(v) && v.length > 0 && v.every((n) => typeof n === "number");

/** Lecture défensive ; les jours passés sont oubliés. Pure. */
export function lirePartageesDepuis(brut: string | null, aujourdhui: string): TablePartagees {
  if (!brut) return {};
  try {
    const out: TablePartagees = {};
    for (const [cle, t] of Object.entries((JSON.parse(brut) ?? {}) as Record<string, Partial<TenuePartagee>>)) {
      if (cle.slice(0, 10) < aujourdhui || !t || !estIds(t.ids) || typeof t.empreinte !== "string") continue;
      out[cle] = { ids: t.ids, empreinte: t.empreinte };
    }
    return out;
  } catch {
    return {};
  }
}

export function lirePartagees(userId: string | null, aujourdhui: string): TablePartagees {
  if (typeof window === "undefined") return {};
  try {
    return lirePartageesDepuis(window.localStorage.getItem(clePartagees(userId)), aujourdhui);
  } catch {
    return {};
  }
}

/** Range la tenue d'un contexte : c'est elle que les autres écrans rendront. */
export function partager(userId: string | null, aujourdhui: string, c: ContextePartage, t: TenuePartagee): void {
  if (typeof window === "undefined" || !t.ids.length) return;
  const table = lirePartagees(userId, aujourdhui);
  const cle = cleDuContexte(c);
  const deja = table[cle];
  if (deja && deja.empreinte === t.empreinte && deja.ids.join(",") === t.ids.join(",")) return;
  try {
    window.localStorage.setItem(clePartagees(userId), JSON.stringify({ ...table, [cle]: t }));
  } catch {
    // Stockage indisponible : chaque écran garde sa tenue, comme avant.
  }
}

/** La tenue rangée pour ce contexte, ou null : autre profil, pièce disparue, ou tenue que la météo de cet écran contredit (`convient`). */
export function tenuePartagee(table: TablePartagees, c: ContextePartage, empreinte: string, convient: (ids: number[]) => boolean): number[] | null {
  const t = table[cleDuContexte(c)];
  return t && t.empreinte === empreinte && convient(t.ids) ? t.ids : null;
}
