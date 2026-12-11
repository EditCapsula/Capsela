import type { ChoixFetes } from "./choixFetes";
import { colorimetrieMoteur } from "./colorimetrieMoteur";
import { CATS } from "./data";
import { ambiancePossible, composerTenuesDeFete, piecesDeFete, poolDeFete, type OccasionFete, type TenueDeFete } from "./editionFetes";
import { paletteHexes, type Profile } from "./profile";
import { poolDePlanification } from "./selectors";
import type { CategoryKey, Item } from "./types";
import type { Weather } from "./data";

/**
 * LES TENUES DE FÊTE D'UN PROFIL (11/12/2026) : le pool et la composition de l'édition fêtes, partagés par la page de l'édition
 * (FetesScreen) et la page Tenue d'un évènement (TenuesScreen, qui propose les autres occasions de l'édition). Une seule façon de
 * composer : changer d'occasion sur la page Tenue donne les mêmes looks que la page de l'édition.
 */
const CAT_KEYS = CATS.map(([k]) => k) as CategoryKey[];

export interface ContexteFete {
  items: Item[];
  capsule: Item[];
  catalogue: Item[];
  profile: Profile;
  meteo: Weather;
}

export const genreFete = (profile: Profile): "femme" | "homme" | null =>
  profile.gender === "femme" || profile.gender === "homme" ? profile.gender : null;

/** Les fêtes en intérieur : toutes les soirées de l'édition (repas de Noël, réveillon, soirée de fêtes), pas le brunch. */
export const enInterieur = (occasion: OccasionFete): boolean => occasion.occasion !== "quotidien";

export function poolDeFeteDuProfil(c: ContexteFete, occasion: OccasionFete, pull: ChoixFetes["pull"]): Item[] {
  const genre = genreFete(c.profile);
  // Les soirées de l'édition se passent en intérieur : des sandales à talons noires y restent portables (arbitré le 11/12/2026).
  const base = poolDePlanification({ items: c.items, capsule: c.capsule, occasion: occasion.occasion, dressingSeul: false, meteo: c.meteo, categories: CAT_KEYS, genre, workMode: "Présentiel", sandalesNoiresFestives: enInterieur(occasion) });
  return poolDeFete(base, piecesDeFete(c.catalogue, genre, c.profile.styles ?? [], pull), pull);
}

/** L'ambiance retenue pour composer : « Esprit de Noël » ne vaut que pour Noël (ambiancePossible). */
export const ambianceRetenue = (choix: ChoixFetes, occasion: OccasionFete) =>
  choix.ambiance && ambiancePossible(choix.ambiance, occasion.cle) ? choix.ambiance : null;

/**
 * LES CHAUSSURES DE LA CAPSULE EN RENFORT (11/12/2026, signalé : « pas de tenue pour brunch », reproduit sur le dressing du compte) :
 * les chaussures du dressing remplacent celles de la capsule (composeWardrobePool). Un dressing dont aucune paire ne va avec l'occasion
 * — des cuissardes, qui ne se portent qu'avec un bas court (R-S32), des sandales d'été, des chaussures de soirée pour un brunch —
 * laissait le moteur sans chaussures, et toutes ses tenues étaient écartées comme incomplètes. Sans tenue complète, les chaussures de la
 * capsule rejoignent le pool, et l'on recompose une fois. Sans effet quand des tenues sortent déjà.
 */
export function composerFeteDuProfil(c: ContexteFete, pool: Item[], occasion: OccasionFete, choix: ChoixFetes): TenueDeFete[] {
  const tenues = composerAvec(c, pool, occasion, choix);
  if (tenues.length) return tenues;
  const ids = new Set(pool.map((p) => p.id));
  const renfort = c.capsule.filter((p) => p.cat === "chaussures" && !ids.has(p.id));
  return renfort.length ? composerAvec(c, [...pool, ...renfort], occasion, choix) : tenues;
}

function composerAvec(c: ContexteFete, pool: Item[], occasion: OccasionFete, choix: ChoixFetes): TenueDeFete[] {
  const genre = genreFete(c.profile);
  return composerTenuesDeFete({
    pool,
    meteo: c.meteo,
    occasion,
    ambiance: ambianceRetenue(choix, occasion),
    pull: choix.pull,
    preferredHexes: paletteHexes(c.profile),
    gender: genre,
    // La morphologie DÉCLARÉE entre dans la note pour une femme seulement (arbitrage du 10/12/2026).
    morphology: genre === "femme" ? c.profile.morphology : null,
    colorimetrie: colorimetrieMoteur(c.profile.colorimetrie),
    coupesPreferees: c.profile.preferencesSilhouette?.coupes ?? null,
  });
}
