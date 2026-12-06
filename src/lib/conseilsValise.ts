/*
 * LES CONSEILS D'UNE VALISE (04/12/2026, demandé en capture d'un planificateur de voyage : une « Note du styliste » et un « N'oubliez
 * pas » ; arbitré : rédigés par une IA ; le rappel couvre la pluie, le soleil, le lavage et les chaussures).
 *
 * Les FAITS du rappel sont calculés ici, à partir de la valise (rappelsDeLaValise, testé) : l'IA les met en phrase sans en ajouter, et
 * sans elle ils s'affichent tels quels (rappelDeRepli). La note, elle, n'existe que si la fonction `conseils-valise` l'a rédigée et que
 * son contrôle l'a acceptée (supabase/functions/_shared/conseilsValise.ts) : sinon, rien. Gardée sur l'appareil, par contenu de valise :
 * une même valise ne la redemande pas.
 */
import { getSupabase, isSupabaseConfigured } from "./supabase";
import { conseilsVitrine } from "./vitrine";
import type { ValiseGardee } from "./valises";
import type { Item } from "./types";
import type { ConseilsLus, DonneesConseils } from "../../supabase/functions/_shared/conseilsValise";

/** Seuils du rappel : un jour de pluie probable, un soleil fort (indice UV de 6, « élevé »). */
export const SEUIL_PLUIE = 50;
export const SEUIL_UV = 6;

const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const jourCourt = (cle: string) => {
  const [a, m, d] = cle.split("-").map(Number);
  const date = new Date(a, m - 1, d);
  return `${JOURS[date.getDay()]} ${d}`;
};

/** Les faits du rappel, dans cet ordre : pluie, soleil, tenues et lavage, chaussures. Seulement ce que la valise dit. */
export function rappelsDeLaValise(valise: Pick<ValiseGardee, "meteos" | "looks" | "lavage">, pieces: Item[], jours: number): string[] {
  const faits: string[] = [];
  const pluvieux = valise.meteos.filter((m) => (m.pluie ?? 0) >= SEUIL_PLUIE);
  if (pluvieux.length) {
    const max = Math.max(...pluvieux.map((m) => m.pluie ?? 0));
    const quand = pluvieux.length === 1 ? `le ${jourCourt(pluvieux[0].jour)}` : `${pluvieux.length} jours sur ${valise.meteos.length}`;
    faits.push(`Risque de pluie jusqu'à ${max} % (${quand}) : prévois un parapluie ou une veste imperméable.`);
  }
  const uvMax = Math.max(-1, ...valise.meteos.map((m) => m.uv ?? -1));
  if (uvMax >= SEUIL_UV) faits.push(`Indice UV jusqu'à ${uvMax} : lunettes de soleil et protection solaire.`);
  const tenues = valise.looks.length;
  if (tenues) {
    faits.push(
      `${tenues} ${tenues > 1 ? "tenues" : "tenue"} pour ${jours} ${jours > 1 ? "jours" : "jour"}` +
        (valise.lavage === true ? ", avec la possibilité de laver sur place." : valise.lavage === false ? ", sans lavage prévu." : ".")
    );
  }
  const paires = pieces.filter((p) => p.cat === "chaussures").length;
  if (paires) faits.push(`${paires} ${paires > 1 ? "paires" : "paire"} de chaussures dans la valise.`);
  return faits;
}

/** Le rappel sans l'IA : les faits, tels quels. */
export function rappelDeRepli(faits: string[]): string | null {
  return faits.length ? faits.join(" ") : null;
}

/** Ce qui part vers la fonction : la valise seule (aucun identifiant, aucune photo, aucune donnée de profil). */
export function donneesConseils(valise: ValiseGardee, pieces: Item[], jours: number, faits: string[]): DonneesConseils {
  return {
    destination: valise.destination,
    periode: periodeEnClair(valise.meteos.map((m) => m.jour)),
    jours,
    meteo: valise.meteos.map((m) => ({
      jour: m.jour,
      temps: m.label,
      tempMin: m.tempMin ?? null,
      tempMax: m.tempMax ?? m.temp,
      pluie: m.pluie ?? null,
      uv: m.uv ?? null,
    })),
    pieces: pieces.map((p) => ({ nom: p.name, categorie: p.cat, couleur: p.color || null, matiere: p.matiere || null })),
    looks: valise.looks.length,
    rappels: faits,
  };
}

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
/** « du 14 au 20 décembre », « du 28 décembre au 3 janvier » ; vide sans jour. */
export function periodeEnClair(jours: string[]): string {
  if (!jours.length) return "";
  const [a, b] = [jours[0], jours[jours.length - 1]].map((j) => j.split("-").map(Number));
  if (a[1] === b[1]) return a[2] === b[2] ? `le ${a[2]} ${MOIS[a[1] - 1]}` : `du ${a[2]} au ${b[2]} ${MOIS[a[1] - 1]}`;
  return `du ${a[2]} ${MOIS[a[1] - 1]} au ${b[2]} ${MOIS[b[1] - 1]}`;
}

// « L'esprit du séjour » (05/12/2026) : une autre forme que la note d'avant, donc une autre clé — une note gardée n'est pas relue.
const CLE = "capsela.espritSejour.";
const empreinte = (d: DonneesConseils) => {
  const s = JSON.stringify(d);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return String(h >>> 0);
};

export type Conseils = ConseilsLus;

/** L'esprit du séjour pour cette valise : gardée sur l'appareil, sinon demandée. null : pas de note (échec, ou démo). */
export async function conseilsDeLaValise(d: DonneesConseils): Promise<Conseils | null> {
  const cle = CLE + empreinte(d);
  try {
    const garde = localStorage.getItem(cle);
    if (garde) return JSON.parse(garde) as Conseils;
  } catch {
    // stockage illisible : on redemande
  }
  if (!isSupabaseConfigured) {
    // La vitrine des stores (vitrine.ts) : la fonction par le relais du script de capture ; la démo, rien.
    const c = (await conseilsVitrine(d)) as Conseils | null;
    return c && typeof c.titre === "string" && typeof c.douceur === "string" ? c : null;
  }
  try {
    const { data, error } = await getSupabase().functions.invoke("conseils-valise", { body: d });
    const c = !error && data?.conseils && typeof data.conseils.titre === "string" && typeof data.conseils.douceur === "string" ? (data.conseils as Conseils) : null;
    if (c) {
      try {
        localStorage.setItem(cle, JSON.stringify(c));
      } catch {
        // pas de place : la note s'affiche quand même
      }
    }
    return c;
  } catch {
    return null;
  }
}
