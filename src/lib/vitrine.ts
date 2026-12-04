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
