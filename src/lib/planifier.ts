import { getSupabase, isSupabaseConfigured } from "./supabase";
import { HUMEURS, type Humeur } from "./humeur";
import { jourLocal } from "./outfitFeedback";
import type { MomentJournee } from "./prevision";
import { estAncienEntretien, normaliserOccasion } from "./occasions";
import type { OccasionKey } from "./types";

/**
 * TENUES PLANIFIÉES — accès à `planned_outfits` (migration 0030).
 *
 * Mêmes conventions que la couche saved_looks / outfit_feedback de
 * dressing.ts : lecture qui rend [] plutôt que de jeter, écriture qui jette
 * pour que l'appelant n'ajoute rien à son state avant confirmation, et mode
 * démo (Supabase non configuré) traité comme une base vide.
 *
 * `jour` est TOUJOURS envoyé en date locale. Le défaut `current_date` de la
 * colonne est en UTC : une tenue planifiée après minuit serait classée la
 * veille. Le défaut n'est qu'un filet, jamais le chemin normal.
 */

export interface TenuePlanifiee {
  id: string;
  /** AAAA-MM-JJ, en date locale. */
  jour: string;
  moment: MomentJournee;
  occasion: OccasionKey;
  /** WorkMode ou DateContext selon l'occasion ; null pour les huit autres. */
  sousChoix: string | null;
  lieu: string;
  typeLieu: string | null;
  dressingSeul: boolean;
  pieceIds: number[];
  /** La PRÉVISION au moment de planifier, pas la météo du jour J. */
  temp: number | null;
  weatherLabel: string | null;
  /**
   * « Une dernière préférence ? » (07/10/2026) : lue et écrite À PART (colonne `mood_style`, migration 0048), jamais
   * dans la requête principale — tant que la colonne n'existe pas, les tenues se chargent et s'enregistrent comme avant.
   */
  /**
   * Plusieurs envies depuis le 01/12/2026 (colonne `mood_styles`, migration 0069). Avant la migration, seule la première est gardée
   * (`mood_style`) ; un plan ancien n'en a qu'une. Absent ou vide : aucune.
   */
  humeurs?: Humeur[];
  /**
   * « Je porterai cette tenue » (04/11/2026, colonne `confirme`, migration 0057) : la personne prévoit de porter ce look. Pas « portée » :
   * le Journal ne l'enregistre que le jour même. Lue et écrite À PART, comme `mood_style` : avant la migration, rien ne casse.
   */
  confirme?: boolean;
  /**
   * Les AUTRES occasions de ce moment (04/11/2026, tenue polyvalente, tenuePolyvalente.ts) : `occasion` reste l'occasion principale, celle
   * pour laquelle le moteur a composé. Colonne `occasions_secondaires` (migration 0058), lue et écrite À PART : avant la migration, rien ne casse.
   */
  occasionsSecondaires?: OccasionKey[];
}

interface PlannedOutfitRow {
  id: number | string;
  jour: string;
  moment: string;
  occasion: string;
  sous_choix: string | null;
  lieu: string;
  type_lieu: string | null;
  dressing_seul: boolean;
  piece_ids: number[];
  temp: number | string | null;
  weather_label: string | null;
}

function rowToTenue(r: PlannedOutfitRow): TenuePlanifiee {
  return {
    id: String(r.id),
    jour: r.jour,
    moment: r.moment as MomentJournee,
    // Une planification d'avant le 08/10/2026 peut porter « festive » : elle se lit « soiree » (occasions.ts) et se réécrit ainsi.
    occasion: normaliserOccasion(r.occasion) ?? (r.occasion as OccasionKey),
    // Une planification « Rendez-vous important » d'avant la fusion (08/10/2026) devient « Travail / Bureau · Entretien ».
    sousChoix: r.sous_choix ?? (estAncienEntretien(r.occasion) ? "Entretien" : null),
    lieu: r.lieu,
    typeLieu: r.type_lieu,
    dressingSeul: r.dressing_seul,
    pieceIds: r.piece_ids ?? [],
    // `numeric` revient en chaîne côté PostgREST — le convertir ici, une
    // fois, plutôt que de laisser chaque écran deviner son type.
    temp: r.temp == null ? null : Number(r.temp),
    weatherLabel: r.weather_label,
  };
}

/** Rend [] en mode démo ou en cas d'échec — l'écran affiche alors « rien de prévu », jamais une erreur. */
export async function fetchTenuesPlanifiees(userId: string): Promise<TenuePlanifiee[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const { data, error } = await getSupabase()
      .from("planned_outfits")
      .select("id, jour, moment, occasion, sous_choix, lieu, type_lieu, dressing_seul, piece_ids, temp, weather_label")
      .eq("user_id", userId)
      .order("jour", { ascending: true });
    if (error) {
      console.error("[planifier] échec fetchTenuesPlanifiees", error);
      return [];
    }
    const tenues = (data as PlannedOutfitRow[]).map(rowToTenue);
    const [humeurs, confirmes, secondaires] = await Promise.all([fetchHumeursPlans(userId), fetchConfirmationsPlans(userId), fetchOccasionsSecondaires(userId)]);
    return tenues.map((t) => ({
      ...t,
      ...(humeurs[t.id]?.length ? { humeurs: humeurs[t.id] } : null),
      ...(confirmes.has(t.id) ? { confirme: true } : null),
      ...(secondaires[t.id]?.length ? { occasionsSecondaires: secondaires[t.id] } : null),
    }));
  } catch (err) {
    console.error("[planifier] échec fetchTenuesPlanifiees", err);
    return [];
  }
}

const CLES_HUMEUR: readonly string[] = HUMEURS.map((h) => h.key);

const humeursConnues = (l: readonly (string | null | undefined)[]): Humeur[] =>
  [...new Set(l.filter((h): h is string => !!h && CLES_HUMEUR.includes(h)))] as Humeur[];

/**
 * Les préférences enregistrées, par id de tenue. `mood_styles` (plusieurs, migration 0069) d'abord ; sans cette colonne, `mood_style`
 * (une seule, migration 0048). {} si aucune n'existe ou en cas d'échec : jamais bloquant.
 */
async function fetchHumeursPlans(userId: string): Promise<Record<string, Humeur[]>> {
  const out: Record<string, Humeur[]> = {};
  try {
    const multi = await getSupabase().from("planned_outfits").select("id, mood_style, mood_styles").eq("user_id", userId);
    if (!multi.error && multi.data) {
      for (const r of multi.data as { id: number | string; mood_style: string | null; mood_styles: string[] | null }[]) {
        const l = humeursConnues(r.mood_styles?.length ? r.mood_styles : [r.mood_style]);
        if (l.length) out[String(r.id)] = l;
      }
      return out;
    }
    const simple = await getSupabase().from("planned_outfits").select("id, mood_style").eq("user_id", userId);
    if (simple.error || !simple.data) return {};
    for (const r of simple.data as { id: number | string; mood_style: string | null }[]) {
      const l = humeursConnues([r.mood_style]);
      if (l.length) out[String(r.id)] = l;
    }
    return out;
  } catch {
    return {};
  }
}

/** Les tenues confirmées (« Je porterai cette tenue »). Vide si la colonne n'existe pas encore (migration 0057) ou en cas d'échec. */
async function fetchConfirmationsPlans(userId: string): Promise<Set<string>> {
  try {
    const { data, error } = await getSupabase().from("planned_outfits").select("id, confirme").eq("user_id", userId).eq("confirme", true);
    if (error || !data) return new Set();
    return new Set((data as { id: number | string }[]).map((r) => String(r.id)));
  } catch {
    return new Set();
  }
}

/** Les autres occasions de chaque tenue polyvalente. {} si la colonne n'existe pas encore (migration 0058) ou en cas d'échec. */
async function fetchOccasionsSecondaires(userId: string): Promise<Record<string, OccasionKey[]>> {
  try {
    const { data, error } = await getSupabase().from("planned_outfits").select("id, occasions_secondaires").eq("user_id", userId).not("occasions_secondaires", "is", null);
    if (error || !data) return {};
    const out: Record<string, OccasionKey[]> = {};
    for (const r of data as { id: number | string; occasions_secondaires: string[] | null }[]) {
      const l = (r.occasions_secondaires ?? []).map((o) => normaliserOccasion(o)).filter((o): o is OccasionKey => !!o);
      if (l.length) out[String(r.id)] = l;
    }
    return out;
  } catch {
    return {};
  }
}

/** Écrit les autres occasions d'une tenue planifiée. false si la colonne n'existe pas encore (migration 0058) ou en cas d'échec. */
export async function enregistrerOccasionsSecondaires(id: string, occasions: OccasionKey[]): Promise<boolean> {
  if (!isSupabaseConfigured) return true;
  try {
    const { error } = await getSupabase()
      .from("planned_outfits")
      .update({ occasions_secondaires: occasions.length ? occasions : null })
      .eq("id", id);
    if (error) console.error("[planifier] échec enregistrerOccasionsSecondaires", error);
    return !error;
  } catch (err) {
    console.error("[planifier] échec enregistrerOccasionsSecondaires", err);
    return false;
  }
}

/** Écrit la confirmation d'une tenue planifiée. false si la colonne n'existe pas encore (migration 0057) ou en cas d'échec. */
export async function enregistrerConfirmationPlan(id: string, confirme: boolean): Promise<boolean> {
  if (!isSupabaseConfigured) return true;
  try {
    const { error } = await getSupabase().from("planned_outfits").update({ confirme }).eq("id", id);
    if (error) console.error("[planifier] échec enregistrerConfirmationPlan", error);
    return !error;
  } catch (err) {
    console.error("[planifier] échec enregistrerConfirmationPlan", err);
    return false;
  }
}

/**
 * Écrit les préférences d'une tenue planifiée : toutes dans `mood_styles` (migration 0069), la première aussi dans `mood_style`, que les
 * versions précédentes de l'app lisent. Avant la migration 0069, seule la première s'écrit. true seulement si TOUTES sont gardées :
 * plusieurs envies réduites à une, ou un échec, se signalent à l'écran.
 */
export async function enregistrerHumeursPlan(id: string, humeurs: readonly Humeur[]): Promise<boolean> {
  if (!humeurs.length) return true;
  try {
    const multi = await getSupabase().from("planned_outfits").update({ mood_style: humeurs[0], mood_styles: [...humeurs] }).eq("id", id);
    if (!multi.error) return true;
    const simple = await getSupabase().from("planned_outfits").update({ mood_style: humeurs[0] }).eq("id", id);
    if (simple.error) console.error("[planifier] échec enregistrerHumeursPlan", simple.error);
    return !simple.error && humeurs.length === 1;
  } catch (err) {
    console.error("[planifier] échec enregistrerHumeursPlan", err);
    return false;
  }
}

/**
 * Enregistre — ou remplace — la tenue d'un créneau.
 *
 * `upsert` sur (user_id, jour, moment) : replanifier le même créneau corrige
 * la ligne au lieu d'en empiler une seconde, ce que la contrainte d'unicité
 * de la migration 0030 rend possible. Deux créneaux distincts le même jour
 * restent deux lignes.
 *
 * Jette en cas d'échec : l'appelant n'ajoute la tenue à son state qu'une fois
 * la promesse résolue, jamais avant (même précaution que insertSavedLook).
 */
export async function upsertTenuePlanifiee(
  userId: string,
  t: Omit<TenuePlanifiee, "id">
): Promise<TenuePlanifiee> {
  const { data, error } = await getSupabase()
    .from("planned_outfits")
    .upsert(
      {
        user_id: userId,
        jour: t.jour,
        moment: t.moment,
        occasion: t.occasion,
        sous_choix: t.sousChoix,
        lieu: t.lieu,
        type_lieu: t.typeLieu,
        dressing_seul: t.dressingSeul,
        piece_ids: t.pieceIds,
        temp: t.temp,
        weather_label: t.weatherLabel,
      },
      { onConflict: "user_id,jour,moment" }
    )
    .select()
    .single();
  if (error || !data) throw error ?? new Error("Échec de l'écriture dans planned_outfits");
  return rowToTenue(data as PlannedOutfitRow);
}

export async function deleteTenuePlanifiee(id: string): Promise<void> {
  const { error } = await getSupabase().from("planned_outfits").delete().eq("id", id);
  if (error) throw error;
}

/**
 * Répartit les tenues entre les deux onglets de la liste.
 *
 * LA BASCULE SE FAIT SUR LE JOUR, PAS SUR L'HEURE. Une tenue prévue ce soir
 * reste « à venir » toute la journée : la faire passer en « passée » à midi
 * parce que le créneau du matin est écoulé demanderait de comparer des heures
 * que la colonne `moment` ne porte pas — elle nomme un moment, elle ne le
 * date pas. Le jour même, tout est à venir.
 *
 * Les à-venir sont triées du plus proche au plus lointain, les passées du
 * plus récent au plus ancien : dans les deux cas, ce qui compte d'abord est
 * en tête.
 */
export function repartirParEcheance(
  tenues: readonly TenuePlanifiee[],
  aujourdHui: string = jourLocal()
): { aVenir: TenuePlanifiee[]; passees: TenuePlanifiee[] } {
  const aVenir: TenuePlanifiee[] = [];
  const passees: TenuePlanifiee[] = [];
  for (const t of tenues) (t.jour >= aujourdHui ? aVenir : passees).push(t);
  aVenir.sort((a, b) => a.jour.localeCompare(b.jour));
  passees.sort((a, b) => b.jour.localeCompare(a.jour));
  return { aVenir, passees };
}

/**
 * La ville d'un lieu enregistré, telle que l'utilisatrice l'a donnée (recette
 * du 26/09/2026 : ne jamais afficher une précision qu'elle n'a pas fournie).
 * Une suggestion choisie est stockée en « Paris, Île-de-France, France » :
 * la ville est le premier segment. Une saisie libre sans virgule reste telle
 * quelle.
 */
export function villeDuLieu(lieu: string): string {
  return lieu.split(",")[0].trim();
}

/**
 * L'ordre d'une journée : la journée entière d'abord (elle couvre les autres),
 * puis matin, après-midi, soirée.
 */
const ORDRE_MOMENTS: Record<MomentJournee, number> = { "Toute la journée": 0, Matin: 1, "Après-midi": 2, Soirée: 3 };

/**
 * Les tenues planifiées d'un jour (AAAA-MM-JJ, date locale), dans l'ordre de
 * la journée — ce que l'Accueil et Tenue rappellent pour le jour consulté
 * (27/09/2026, navigation par date reliée à Planifier).
 */
export function plansDuJour(tenues: readonly TenuePlanifiee[], jour: string): TenuePlanifiee[] {
  return tenues.filter((t) => t.jour === jour).sort((a, b) => ORDRE_MOMENTS[a.moment] - ORDRE_MOMENTS[b.moment]);
}
