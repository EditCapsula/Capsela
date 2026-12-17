import { computeDefaultCapsule, raisonHorsCapsule, saisonCapsuleDuJour, weatherForDay } from "./capsule";
import type { CatalogItem } from "./catalog";
import { sansPullDeNoelHorsNoel } from "./editionFetes";
import { avecTirageDeterministe, graineIdees } from "./looks";
import { generateOutfitWithFallback } from "./logic";
import { EMPTY_PROFILE, type Gender, type StyleId } from "./profile";
import type { Weather } from "./data";
import type { CapsuleSeason, DateContext, Item, OccasionKey, WorkMode } from "./types";

/*
 * LE BAC À SABLE DES RÈGLES (17/12/2026, lot 2 de l'administration ; demandé : « commence par le bac à sable des règles »). Un
 * scénario — genre, style, occasion, température, pluie, saison de capsule — et ce que le moteur en fait réellement : la capsule
 * calculée sur le vrai catalogue (pièces gelées exclues, comme dans l'app), puis des tirages du moteur unique
 * (generateOutfitWithFallback), avec ce qu'il a dû relâcher pour y arriver. Et pour une pièce donnée, pourquoi elle n'est pas dans la
 * capsule (raisonHorsCapsule, la même explication que « Pourquoi ? » des pièces partenaires).
 *
 * C'est le parcours d'une personne SANS DRESSING (la capsule seule) : le dressing réel d'un compte n'entre pas ici. Le moteur n'est ni
 * copié ni modifié ; aucun levier de mesure n'est passé. Lecture seule. Fonctions pures, testées.
 */

export interface Scenario {
  genre: Gender;
  style: StyleId;
  occasion: OccasionKey;
  temperature: number;
  pluie: boolean;
  /** La saison de la capsule ; null : celle que l'app déduit de la température (saisonCapsuleDuJour). */
  saison: CapsuleSeason | null;
  workMode?: WorkMode;
  dateContext?: DateContext;
}

export interface TenueSimulee {
  pieces: CatalogItem[];
  /** Le palier de formalité demandé par l'occasion, et celui que le moteur a pu tenir. */
  formaliteDemandee: number;
  formaliteObtenue: number;
  /** Une catégorie a été servie par un barreau qui abandonne l'occasion déclarée sur les pièces. */
  occasionRelachee: boolean;
}

export interface Simulation {
  meteo: Weather;
  saison: CapsuleSeason;
  capsule: CatalogItem[];
  tenues: TenueSimulee[];
  /** Aucune tenue complète : la raison structurée du moteur. */
  echec: "missing_required_category" | "formality_gap" | "no_match" | null;
}

/** La météo du scénario, comme l'app la reçoit (weatherForDay). */
export function meteoDuScenario(s: Pick<Scenario, "temperature" | "pluie">, saison: CapsuleSeason): Weather {
  return weatherForDay(s.temperature, s.pluie ? "Pluie" : "Ensoleillé", saison);
}

/**
 * La simulation : la capsule du profil, puis `tirages` tirages du moteur, dédoublonnés (une même tenue n'est montrée qu'une fois).
 * `graine` rend les tirages reproductibles (même scénario, même graine : mêmes tenues) ; « Autres tirages » la change. `date` sert au
 * seul filtre des pulls de Noël, comme dans l'app.
 */
export function simuler(s: Scenario, catalogue: readonly CatalogItem[], options: { tirages?: number; graine?: number; date?: Date } = {}): Simulation {
  const tirages = options.tirages ?? 6;
  const saison = s.saison ?? saisonCapsuleDuJour(s.temperature);
  const meteo = meteoDuScenario(s, saison);
  const profil = { ...EMPTY_PROFILE, gender: s.genre, styles: [s.style] };
  const capsule = computeDefaultCapsule(profil, meteo, [], saison, [...catalogue]);
  const pool = sansPullDeNoelHorsNoel(capsule as Item[], options.date ?? new Date()) as CatalogItem[];
  const parId = new Map(pool.map((p) => [p.id, p]));
  const vues = new Set<string>();
  const tenues: TenueSimulee[] = [];
  let echec: Simulation["echec"] = null;
  for (let i = 0; i < tirages * 4 && tenues.length < tirages; i++) {
    const r = avecTirageDeterministe(graineIdees((options.graine ?? 0) * 1000 + i, s.occasion, pool), () =>
      generateOutfitWithFallback(pool, meteo, s.occasion, s.workMode ?? "Présentiel", s.dateContext ?? "Verre", [], s.genre, saison)
    );
    if (r.noCompleteOutfit) {
      echec = r.reason ?? "no_match";
      break;
    }
    const cle = [...r.ids].sort((a, b) => a - b).join(",");
    if (vues.has(cle)) continue;
    vues.add(cle);
    tenues.push({
      pieces: r.ids.map((id) => parId.get(id)).filter((p): p is CatalogItem => Boolean(p)),
      formaliteDemandee: r.requestedFormality,
      formaliteObtenue: r.resolvedFormality,
      occasionRelachee: r.occasionRelachee,
    });
  }
  return { meteo, saison, capsule: pool, tenues, echec };
}

/** Pourquoi cette pièce n'est pas (ou est) dans la capsule du scénario : la raison de raisonHorsCapsule. */
export function pourquoiPas(piece: CatalogItem, s: Scenario, catalogue: readonly CatalogItem[]) {
  const saison = s.saison ?? saisonCapsuleDuJour(s.temperature);
  return raisonHorsCapsule(piece, { ...EMPTY_PROFILE, gender: s.genre, styles: [s.style] }, saison, [...catalogue]);
}

const PALIERS = ["Sport", "Décontracté", "Casual chic", "Business casual", "Habillé"];
/** Le nom d'un palier de formalité (0 à 4). */
export const libellePalier = (n: number): string => PALIERS[n] ?? `Palier ${n}`;

/** Ce que le moteur a relâché pour cette tenue, en clair ; vide s'il n'a rien relâché. Pure, testée. */
export function relachements(t: Pick<TenueSimulee, "formaliteDemandee" | "formaliteObtenue" | "occasionRelachee">): string[] {
  const out: string[] = [];
  if (t.formaliteObtenue !== t.formaliteDemandee) {
    out.push(`Formalité abaissée : ${libellePalier(t.formaliteDemandee)} demandé, ${libellePalier(t.formaliteObtenue)} obtenu.`);
  }
  if (t.occasionRelachee) out.push("Occasion élargie : une pièce déclarée pour d'autres occasions a servi.");
  return out;
}

/** La raison d'un échec complet, en clair. Pure, testée. */
export function phraseEchec(e: NonNullable<Simulation["echec"]>): string {
  if (e === "missing_required_category") return "Aucune tenue : la capsule n'a ni haut et bas, ni robe ou combinaison.";
  if (e === "formality_gap") return "Aucune tenue : la capsule n'a pas de pièces assez habillées pour cette occasion.";
  return "Aucune tenue : aucune combinaison ne passe l'occasion et la météo avec cette capsule.";
}
