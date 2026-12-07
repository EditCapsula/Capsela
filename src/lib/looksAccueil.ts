/*
 * LES LOOKS DE L'ÉCRAN D'ACCUEIL (07/12/2026, demandé : « rendre plus attrayant et dynamique cette première étape »). Avant toute
 * inscription, l'accueil montre ce que fait Capsela au lieu de seulement l'écrire : quatre tenues qui s'enchaînent, chacune sous une
 * météo et pour une occasion.
 *
 * Aucune tenue n'est écrite à la main : chacune sort du SEUL moteur (generateOutfitWithFallback), tirée dans la capsule que
 * computeDefaultCapsule bâtit pour un profil d'exemple (genre, style, saison), à la météo et pour l'occasion de la scène. La légende
 * affichée (« Pluie · 11° · Travail ») dit donc exactement ce que le moteur a reçu. Tirage déterministe : le même catalogue donne les
 * mêmes looks à chaque ouverture.
 *
 * Une scène dont une pièce n'a pas encore d'image est écartée (jamais une silhouette ni un trou sur le premier écran) ; sans catalogue
 * illustré (mode démo, réseau absent), la liste est vide et l'accueil reste celui d'avant, en texte seul.
 */
import { computeDefaultCapsule, representativeWeatherFor } from "./capsule";
import { OCC_SHORT } from "./data";
import { generateOutfitWithFallback } from "./logic";
import { avecTirageDeterministe } from "./looks";
import { EMPTY_PROFILE } from "./profile";
import type { CatalogItem } from "./catalog";
import type { CapsuleSeason, Item, OccasionKey } from "./types";

export interface SceneAccueil {
  genre: "femme" | "homme";
  style: string;
  saison: CapsuleSeason;
  temp: number;
  /** Le libellé météo passé au moteur — il décide aussi de la pluie (isRainy). */
  meteo: string;
  /** Ce que la légende en dit, plus court. */
  meteoCourte: string;
  occasion: Exclude<OccasionKey, "all">;
}

/** Alternance femme / homme, quatre saisons, quatre occasions : l'app est mixte et suit la météo, sans qu'il faille l'écrire. */
export const SCENES_ACCUEIL: readonly SceneAccueil[] = [
  { genre: "femme", style: "classique_chic", saison: "Automne", temp: 11, meteo: "Pluie", meteoCourte: "Pluie", occasion: "travail_formel" },
  { genre: "homme", style: "casual_chic", saison: "Printemps", temp: 19, meteo: "Ensoleillé", meteoCourte: "Soleil", occasion: "quotidien" },
  { genre: "femme", style: "boheme", saison: "Été", temp: 26, meteo: "Ensoleillé", meteoCourte: "Soleil", occasion: "date" },
  { genre: "homme", style: "minimaliste", saison: "Hiver", temp: 4, meteo: "Nuageux", meteoCourte: "Nuageux", occasion: "soiree" },
];

export interface LookAccueil {
  cle: string;
  pieces: Item[];
  legende: string;
}

const aUneImage = (it: Item): boolean => Boolean(it.imageUrl) && it.imageStatus !== "generating" && it.imageStatus !== "error";

/** `traduire` : le t() de l'interface (langue.ts) — la légende suit la langue de l'app. */
export function legendeScene(s: SceneAccueil, traduire: (texte: string) => string = (x) => x): string {
  return `${traduire(s.meteoCourte)} · ${s.temp}° · ${traduire(OCC_SHORT[s.occasion])}`;
}

export function looksAccueil(
  catalogue: readonly CatalogItem[],
  traduire: (texte: string) => string = (x) => x,
  scenes: readonly SceneAccueil[] = SCENES_ACCUEIL
): LookAccueil[] {
  if (!catalogue.length) return [];
  const looks: LookAccueil[] = [];
  scenes.forEach((s, i) => {
    const meteo = { ...representativeWeatherFor(s.saison, s.temp), label: s.meteo };
    const profil = { ...EMPTY_PROFILE, gender: s.genre, styles: [s.style] };
    const capsule = computeDefaultCapsule(profil, meteo, [], s.saison, [...catalogue]);
    if (!capsule.length) return;
    const { ids } = avecTirageDeterministe(1000 + i, () =>
      generateOutfitWithFallback(capsule, meteo, s.occasion, "Présentiel", "Verre", [], s.genre, s.saison)
    );
    const pieces = ids.map((id) => capsule.find((it) => it.id === id)).filter((it): it is CatalogItem => Boolean(it));
    if (pieces.length < 2 || pieces.length !== ids.length || !pieces.every(aUneImage)) return;
    looks.push({ cle: `${s.genre}-${s.style}-${s.saison}-${ids.join(".")}`, pieces, legende: legendeScene(s, traduire) });
  });
  return looks;
}
