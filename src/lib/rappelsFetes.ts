/**
 * LES RAPPELS DES FÊTES SUR LE TÉLÉPHONE (22/12/2026, demandé : « envoyer sur tous les téléphones une notification pour les fêtes de
 * Noël », avec « une notion de Tu ne sais pas quoi porter pour le réveillon de Noël »).
 *
 * Deux notifications LOCALES, comme celle de la tenue du jour (notifications.ts) : l'app n'a pas de serveur d'envoi, elle les programme
 * elle-même à son ouverture. Elles n'atteignent donc que les téléphones où cette version a été ouverte avant l'heure dite.
 *
 * - Noël : le 23 décembre à 18 h ; pour une app ouverte après, le 24 à 11 h ; ensuite, rien.
 * - Nouvel An : le 29 décembre à 18 h ; pour une app ouverte après, le 31 à 11 h ; ensuite, rien.
 *
 * UNE SEULE FOIS CHACUNE. Les notifications sont reprogrammées à chaque retour dans l'app : sans mémoire, ouvrir l'app après le rappel
 * du 23 programmerait aussi celui du 24. Le moment retenu est donc gardé sur l'appareil, et n'est plus changé.
 */
import type { Langue } from "./langue";

export interface RappelFetes {
  id: number;
  /** « noel-2026 » : un rappel par fête et par année. */
  cle: string;
  at: Date;
  titre: string;
  texte: string;
}

/** Hors des identifiants de la tenue du jour (1 à 14), de l'essai (99) et des reprises (100 à 131). */
const ID_NOEL = 140;
const ID_NOUVEL_AN = 141;
export const IDS_RAPPELS_FETES: readonly number[] = [ID_NOEL, ID_NOUVEL_AN];
export const ouvreLesFetes = (id: number | undefined | null): boolean => typeof id === "number" && IDS_RAPPELS_FETES.includes(id);

/** Le moment gardé de chaque rappel déjà programmé (clé → millisecondes). */
export type RappelsGardes = Record<string, number>;

const RAPPELS: readonly { id: number; cle: string; moments: readonly [jour: number, heure: number][]; textes: Record<Langue, { titre: string; texte: string }> }[] = [
  {
    id: ID_NOEL,
    cle: "noel",
    moments: [[23, 18], [24, 11]],
    textes: {
      fr: { titre: "Quoi porter au réveillon de Noël ?", texte: "Tu ne sais pas encore ? Choisis ton ambiance, Capsela compose tes looks de fêtes." },
      en: { titre: "What to wear on Christmas Eve?", texte: "Not sure yet? Choose your mood, and Capsela puts together your holiday looks." },
    },
  },
  {
    id: ID_NOUVEL_AN,
    cle: "nouvel-an",
    moments: [[29, 18], [31, 11]],
    textes: {
      fr: { titre: "Quoi porter au réveillon du Nouvel An ?", texte: "Tu ne sais pas encore ? Choisis ton ambiance, Capsela compose tes looks de fêtes." },
      en: { titre: "What to wear on New Year's Eve?", texte: "Not sure yet? Choose your mood, and Capsela puts together your holiday looks." },
    },
  },
];

/** Les rappels encore à venir, en heure locale ; seulement en décembre, quand l'édition fêtes est ouverte. Pure, testée. */
export function rappelsDesFetes(maintenant: Date, gardes: RappelsGardes, langue: Langue): RappelFetes[] {
  if (maintenant.getMonth() !== 11) return [];
  const annee = maintenant.getFullYear();
  // Une minute de marge, comme pour la tenue du jour.
  const aVenir = (d: Date) => d.getTime() > maintenant.getTime() + 60_000;
  return RAPPELS.flatMap((r) => {
    const cle = `${r.cle}-${annee}`;
    const garde = gardes[cle];
    const at = typeof garde === "number" ? new Date(garde) : r.moments.map(([jour, heure]) => new Date(annee, 11, jour, heure)).find(aVenir);
    return at && aVenir(at) ? [{ id: r.id, cle, at, ...r.textes[langue] }] : [];
  });
}

const CLE = "capsela.rappelsFetes";

export function lireRappelsGardes(): RappelsGardes {
  try {
    const v: unknown = JSON.parse(window.localStorage.getItem(CLE) ?? "{}");
    return v && typeof v === "object" ? (v as RappelsGardes) : {};
  } catch {
    return {};
  }
}

/** À appeler une fois les rappels réellement programmés : ceux d'une autre année sont oubliés. */
export function garderRappels(rappels: readonly RappelFetes[], maintenant: Date): void {
  try {
    const annee = `-${maintenant.getFullYear()}`;
    const deLAnnee = Object.entries(lireRappelsGardes()).filter(([cle]) => cle.endsWith(annee));
    window.localStorage.setItem(CLE, JSON.stringify({ ...Object.fromEntries(deLAnnee), ...Object.fromEntries(rappels.map((r) => [r.cle, r.at.getTime()])) }));
  } catch {
    // Stockage refusé : au pire, le rappel du lendemain part aussi.
  }
}
