import { isRainy } from "./data";
import { CHAUSSURES_OUVERTES, estChaussureDEte, exterieurTropChaud, SEUIL_CHAUSSURES_D_ETE, TOP_LAYER_CATS } from "./logic";
import type { CategoryKey, Item } from "./types";

/*
 * UN LOOK DÉJÀ COMPOSÉ CONTREDIT-IL LA MÉTÉO DU JOUR ? (30/11/2026, signalé : jupe, débardeur et sandales de la valise « Italie » à
 * l'accueil par 4° ; arbitré : A et B.)
 *
 * Module pur. Les looks d'une valise sont composés au départ, pour la météo connue alors ; le jour venu, la météo peut les contredire.
 * Cette fonction relit le look avec les RÈGLES DURES MÉTÉO du moteur (logic.ts, hardCategoryFilter et applyTempFilter), à l'identique et
 * sans en inventer : un constat, jamais une nouvelle règle.
 *   · R-B20 short jamais à 22° ou moins ;
 *   · R-B21 chaussures ouvertes jamais sous la pluie ou la neige ;
 *   · R-B22 chaussures d'été jamais sous SEUIL_CHAUSSURES_D_ETE (15°) ;
 *   · bornes déclarées (meteoMinTemp / meteoMaxTemp) : sous la minimale, sauf les pièces que le moteur compense par une couche ou un
 *     collant (haut, pull, robe, combinaison, jupe, short) ; au-dessus de la maximale, toujours ; l'extérieur trop chaud (exterieurTropChaud).
 * Une pièce sans borne déclarée n'est jamais jugée sur sa borne : comme le moteur.
 */

const TEMP_COMPENSATED_CATS: readonly CategoryKey[] = [...TOP_LAYER_CATS, "robe", "combinaison", "jupe", "short"];

export interface MeteoDuLook {
  temp: number;
  label: string;
}

/** Les pièces du look que la météo contredit (vide : le look convient). Pure. */
export function piecesContreLaMeteo(pieces: readonly Item[], meteo: MeteoDuLook): Item[] {
  const pluie = isRainy(meteo);
  return pieces.filter((i) => {
    if (i.cat === "short" && meteo.temp <= 22) return true;
    if (pluie && i.cat === "chaussures" && i.shoeType && CHAUSSURES_OUVERTES.includes(i.shoeType)) return true;
    if (meteo.temp < SEUIL_CHAUSSURES_D_ETE && estChaussureDEte(i)) return true;
    if (i.meteoMinTemp != null && meteo.temp < i.meteoMinTemp && !TEMP_COMPENSATED_CATS.includes(i.cat)) return true;
    if (i.meteoMaxTemp != null && meteo.temp > i.meteoMaxTemp) return true;
    if (exterieurTropChaud(i, meteo.temp)) return true;
    return false;
  });
}

/** Vrai quand la météo contredit au moins une pièce du look. Pure. */
export const lookContreLaMeteo = (pieces: readonly Item[], meteo: MeteoDuLook): boolean => piecesContreLaMeteo(pieces, meteo).length > 0;
