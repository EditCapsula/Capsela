/*
 * LE MODE VITRINE (04/12/2026, demandé : « pour les stores Google et Apple il faudrait refaire les visuels »). Les captures des fiches
 * des stores se font sur GitHub (workflow captures-stores.yml) : l'app y tourne en démo, sans compte, mais avec le VRAI catalogue
 * (ses images), un dressing d'exemple et la météo réelle de Paris, lus dans un fichier préparé au même moment
 * (public/vitrine/donnees.json, scripts/vitrine/preparer.audit.ts — jamais commité).
 *
 * Activé seulement par NEXT_PUBLIC_VITRINE=1 au moment de la construction : sans elle (l'app publiée, le site), `estVitrine` vaut false,
 * aucune donnée n'est lue et le comportement est exactement celui d'avant.
 */
import type { VestiaireRow } from "./vestiaire";
import type { Prevision } from "./prevision";
import type { City, Item } from "./types";

export const estVitrine = process.env.NEXT_PUBLIC_VITRINE === "1";

export interface DonneesVitrine {
  lignes: VestiaireRow[];
  dressing: { femme: Item[]; homme: Item[] };
  meteo: City | null;
  prevision: Prevision | null;
  /**
   * La prévision réelle des destinations de valise des captures (04/12/2026, demandé : une valise pour Bangkok dont les tenues
   * correspondent à Bangkok), demandée à la fonction `weather` au même moment. Clé : le nom de la ville en minuscules.
   */
  previsions?: Record<string, Prevision>;
}

let promesse: Promise<DonneesVitrine | null> | null = null;

/** Les données de la vitrine ; null hors vitrine, ou fichier absent. */
export function donneesVitrine(): Promise<DonneesVitrine | null> {
  if (!estVitrine) return Promise.resolve(null);
  promesse ??= fetch("/vitrine/donnees.json")
    .then((r) => (r.ok ? (r.json() as Promise<DonneesVitrine>) : null))
    .catch(() => null);
  return promesse;
}

/**
 * « L'ESPRIT DU SÉJOUR » EN VITRINE (05/12/2026, demandé : des visuels des stores avec cet onglet). La vitrine n'a pas de compte : la
 * demande part vers /vitrine/conseils, que le script de capture (scripts/vitrine/captures.mjs) relaie à la fonction `conseils-valise`
 * avec la clé du workflow — la clé ne quitte jamais le script, l'app construite ne la connaît pas. Sans relais : null, comme en démo.
 */
export async function conseilsVitrine(donnees: unknown): Promise<unknown> {
  if (!estVitrine) return null;
  try {
    const r = await fetch("/vitrine/conseils", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(donnees) });
    return r.ok ? ((await r.json()) as { conseils?: unknown }).conseils ?? null : null;
  } catch {
    return null;
  }
}

/** La prévision d'une ville en vitrine : celle de la destination quand elle a été préparée, sinon celle de Paris (comme avant). */
export async function previsionVitrine(ville: string): Promise<Prevision | null> {
  const d = await donneesVitrine();
  if (!d) return null;
  return d.previsions?.[ville.trim().toLowerCase()] ?? d.prevision;
}
