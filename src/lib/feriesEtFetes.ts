import { aTraduire } from "./langue";
import type { OccasionKey } from "./types";

/*
 * LES FÉRIÉS ET LES FÊTES DU PAYS (25/12/2026, demandé : « tu dois tenir compte du calendrier et de la géolocalisation pour les tenues.
 * Aujourd'hui par exemple nous sommes le 25, on devrait avoir dans le carrousel la mention de Noël »). Module pur, testé.
 *
 *   · Les JOURS FÉRIÉS du pays où l'on se trouve : un jour férié n'est pas un jour travaillé, même si « Mon rythme » dit le contraire
 *     (le 25/12/2026 est un vendredi). Seuls les fériés NATIONAUX des pays listés : un férié régional (Alsace-Moselle, cantons
 *     suisses, provinces) ne s'applique pas, faute de savoir la région.
 *   · Les FÊTES du calendrier : le réveillon de Noël, Noël, le réveillon du Nouvel An et le jour de l'An. Une fête « de journée »
 *     (Noël, le jour de l'An) donne son occasion à la tenue du jour ; une fête « du soir » (les réveillons) ne touche pas à la journée,
 *     qui peut être travaillée, mais sa carte passe dans les premières du carrousel. La carte de l'occasion d'une fête porte son nom
 *     (« Pour Noël »).
 *   · Les occasions sont celles de l'édition fêtes (arbitrage du 10/12/2026, editionFetes.ts) : le repas de Noël et le réveillon du
 *     Nouvel An sont des soirées, le brunch des retrouvailles un quotidien. Le jour de Noël et le jour de l'An prennent celle du brunch
 *     (quotidien) : arbitré le 25/12/2026 par la propriétaire (« Tenue de brunch »), le repas de Noël restant celui du 24 au soir.
 *
 * Le PAYS vient de la ville de la météo (position de l'appareil, sinon ville du profil ou dernière position), sinon de la région de
 * l'appareil (« fr-BE »). Un pays absent de la liste n'a ni férié ni fête : aucune date n'est supposée là où l'app ne la connaît pas.
 */

export const PAYS_DU_CALENDRIER = ["FR", "BE", "LU", "CH"] as const;
export type PaysDuCalendrier = (typeof PAYS_DU_CALENDRIER)[number];

const estPaysConnu = (p: string): p is PaysDuCalendrier => (PAYS_DU_CALENDRIER as readonly string[]).includes(p);

/**
 * Le pays dont le calendrier s'applique. `paysMeteo` : le code ISO de la ville de la météo ; `meteoParDefaut` : vrai quand cette
 * ville est celle posée faute de mieux, qui ne dit rien de la personne ; `langueAppareil` : `navigator.language` (« fr-FR »).
 * Une ville réelle hors de la liste l'emporte sur la région de l'appareil : on sait alors où l'on est, et ce n'est pas un pays connu.
 */
export function paysDuCalendrier(paysMeteo: string | null | undefined, meteoParDefaut: boolean, langueAppareil: string | null | undefined): PaysDuCalendrier | null {
  const meteo = (paysMeteo ?? "").trim().toUpperCase();
  if (!meteoParDefaut && /^[A-Z]{2}$/.test(meteo)) return estPaysConnu(meteo) ? meteo : null;
  const region = (langueAppareil ?? "").split(/[-_]/)[1]?.toUpperCase() ?? "";
  return estPaysConnu(region) ? region : null;
}

// ── Les jours fériés ─────────────────────────────────────────────────────────

/** Le dimanche de Pâques (calendrier grégorien, algorithme de Meeus/Jones/Butcher), à minuit local. */
export function dimancheDePaques(annee: number): Date {
  const a = annee % 19;
  const b = Math.floor(annee / 100);
  const c = annee % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mois = Math.floor((h + l - 7 * m + 114) / 31);
  const jour = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(annee, mois - 1, jour);
}

type Ferie = { nom: string } & ({ jour: string } | { paques: number });

// Les fériés nationaux, « MM-JJ » ou décalage en jours depuis le dimanche de Pâques.
const NOUVEL_AN: Ferie = { nom: "Jour de l'An", jour: "01-01" };
const LUNDI_DE_PAQUES: Ferie = { nom: "Lundi de Pâques", paques: 1 };
const FETE_DU_TRAVAIL: Ferie = { nom: "Fête du Travail", jour: "05-01" };
const ASCENSION: Ferie = { nom: "Ascension", paques: 39 };
const LUNDI_DE_PENTECOTE: Ferie = { nom: "Lundi de Pentecôte", paques: 50 };
const ASSOMPTION: Ferie = { nom: "Assomption", jour: "08-15" };
const TOUSSAINT: Ferie = { nom: "Toussaint", jour: "11-01" };
const ARMISTICE: Ferie = { nom: "Armistice", jour: "11-11" };
const NOEL: Ferie = { nom: "Noël", jour: "12-25" };

const FERIES: Record<PaysDuCalendrier, readonly Ferie[]> = {
  FR: [
    NOUVEL_AN, LUNDI_DE_PAQUES, FETE_DU_TRAVAIL, { nom: "Victoire 1945", jour: "05-08" }, ASCENSION, LUNDI_DE_PENTECOTE,
    { nom: "Fête nationale", jour: "07-14" }, ASSOMPTION, TOUSSAINT, ARMISTICE, NOEL,
  ],
  BE: [NOUVEL_AN, LUNDI_DE_PAQUES, FETE_DU_TRAVAIL, ASCENSION, LUNDI_DE_PENTECOTE, { nom: "Fête nationale", jour: "07-21" }, ASSOMPTION, TOUSSAINT, ARMISTICE, NOEL],
  LU: [
    NOUVEL_AN, LUNDI_DE_PAQUES, FETE_DU_TRAVAIL, { nom: "Journée de l'Europe", jour: "05-09" }, ASCENSION, LUNDI_DE_PENTECOTE,
    { nom: "Fête nationale", jour: "06-23" }, ASSOMPTION, TOUSSAINT, NOEL, { nom: "Saint-Étienne", jour: "12-26" },
  ],
  // Les fériés communs à tous les cantons ; les autres (Vendredi saint, lundi de Pâques, 26 décembre…) varient d'un canton à l'autre.
  CH: [NOUVEL_AN, ASCENSION, { nom: "Fête nationale", jour: "08-01" }, NOEL],
};

const mmjj = (d: Date) => `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Le nom du jour férié national de `d` dans `pays`, null sinon (ou sans pays connu). Nom interne, jamais affiché : non traduit. */
export function jourFerie(d: Date, pays: PaysDuCalendrier | null | undefined): string | null {
  if (!pays) return null;
  const jour = mmjj(d);
  const paques = dimancheDePaques(d.getFullYear());
  const ecart = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - paques.getTime()) / 86_400_000);
  return FERIES[pays].find((f) => ("jour" in f ? f.jour === jour : f.paques === ecart))?.nom ?? null;
}

// ── Les fêtes ────────────────────────────────────────────────────────────────

export type CleFeteDuJour = "reveillon_noel" | "noel" | "reveillon_nouvel_an" | "jour_de_l_an";

export interface FeteDuJour {
  cle: CleFeteDuJour;
  /** Le surtitre de la carte de son occasion dans le carrousel. */
  surtitre: string;
  occasion: OccasionKey;
  /** « journee » : l'occasion de la tenue du jour ; « soir » : la journée garde son occasion, la carte du soir passe devant. */
  moment: "journee" | "soir";
}

const FETES: Record<string, FeteDuJour> = {
  "12-24": { cle: "reveillon_noel", surtitre: aTraduire("Pour le réveillon de Noël"), occasion: "soiree", moment: "soir" },
  "12-25": { cle: "noel", surtitre: aTraduire("Pour Noël"), occasion: "quotidien", moment: "journee" },
  "12-31": { cle: "reveillon_nouvel_an", surtitre: aTraduire("Pour le réveillon du Nouvel An"), occasion: "soiree", moment: "soir" },
  "01-01": { cle: "jour_de_l_an", surtitre: aTraduire("Pour le jour de l'An"), occasion: "quotidien", moment: "journee" },
};

/** La fête de `d` là où l'on est : seulement dans un pays dont l'app connaît le calendrier. */
export function feteDuJour(d: Date, pays: PaysDuCalendrier | null | undefined): FeteDuJour | null {
  if (!pays) return null;
  return FETES[mmjj(d)] ?? null;
}
