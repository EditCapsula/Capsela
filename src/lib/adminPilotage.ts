import { getSupabase, isSupabaseConfigured } from "./supabase";

/**
 * LE PILOTAGE DE L'ADMINISTRATION (10/12/2026, docs/administration-refonte.md) : la vue d'ensemble, les comptes et le suivi technique.
 * Toutes les lectures passent par les fonctions de la migration 0072, qui vérifient `est_administrateur()` dans la base et ne
 * renvoient que des nombres et des dates — jamais d'e-mail, de nom ni de photo.
 *
 * Chaque lecture dit ce qu'elle a obtenu : les données, « migration » (la fonction n'existe pas encore : 0072 à exécuter), ou une
 * erreur. Jamais un zéro inventé à la place d'une donnée absente.
 */

export type Lecture<T> = { etat: "ok"; donnees: T } | { etat: "migration" } | { etat: "erreur"; message: string };

export interface Statistiques {
  comptes: number;
  profils_completes: number;
  actifs_7j: number;
  actifs_30j: number;
  pieces_catalogue: number;
  pieces_gelees: number;
  pieces_dressing: number;
  autres_tenues_30j: number;
  tenues_portees: number;
  tenues_portees_30j: number;
  looks: number;
  planifications: number;
  valises: number;
  premium_actifs: number;
  premium_par_source: Record<string, number>;
  /** Les comptes administrateurs et de test, hors des chiffres (migration 0076) ; null avant la migration : tous sont comptés. */
  comptes_exclus: number | null;
}

export interface SemaineInscriptions {
  semaine: string;
  inscriptions: number;
}

export interface CompteResume {
  id: string;
  inscrit_le: string;
  derniere_connexion: string | null;
  derniere_activite: string | null;
  profil_complete: boolean;
  premium: boolean;
  premium_source: string | null;
  pieces_dressing: number;
  tenues_portees: number;
  total: number;
}

export interface FicheCompte {
  id: string;
  inscrit_le: string;
  derniere_connexion: string | null;
  email_confirme: boolean;
  connexion: string;
  profil_complete: boolean;
  premium: boolean;
  premium_source: string | null;
  premium_expire_le: string | null;
  pieces_dressing: number;
  tenues_portees: number;
  derniere_tenue_portee: string | null;
  autres_tenues_30j: number;
  looks: number;
  planifications: number;
  valises: number;
  administrateur: boolean;
  /** Compte de test, exclu des chiffres (migration 0076) ; absent avant la migration. */
  compte_test?: boolean;
  /** Le profil de style (arbitré le 10/12/2026 ; politique de confidentialité, section 4). */
  genre: string | null;
  morphologie: string | null;
  styles: string[];
  colorimetrie: string | null;
}

/** La répartition des profils complétés : des nombres de comptes par valeur, jamais une personne. */
export interface Repartitions {
  profils: number;
  genres: Record<string, number>;
  morphologies: Record<string, number>;
  styles: Record<string, number>;
  colorimetries: Record<string, number>;
}

/** Les lignes d'une répartition, la plus fréquente d'abord, avec leur part des profils. Pure, testée. */
export function lignesRepartition(valeurs: Record<string, number>, total: number): { cle: string; n: number; part: number | null }[] {
  return Object.entries(valeurs)
    .map(([cle, n]) => ({ cle, n, part: pourcentage(n, total) }))
    .sort((a, b) => b.n - a.n || a.cle.localeCompare(b.cle));
}

export interface Suivi {
  images: { total: number; reussies: number; echouees: number; cout_estime: number };
  /** `pieces` : depuis la migration 0077, les numéros des pièces proposées encore sans image (seules leurs erreurs sont rendues). Absent avant. */
  erreurs_images: { le: string; cle: string; erreur: string; pieces?: number[] | null }[];
  appels_ia: Record<string, number>;
  administrateurs: number;
}

/** Une erreur de PostgREST veut-elle dire « la fonction n'existe pas encore » (migration 0072 non exécutée) ? Pure, testée. */
export function estFonctionAbsente(erreur: { code?: string; message?: string } | null | undefined): boolean {
  if (!erreur) return false;
  return erreur.code === "PGRST202" || erreur.code === "42883" || /could not find the function|does not exist/i.test(erreur.message ?? "");
}

/** Une part en pourcentage, arrondie ; null quand le total est nul (pas de « 0 % » qui laisserait croire à une mesure). Pure, testée. */
export function pourcentage(partie: number, total: number): number | null {
  if (!total || total < 0) return null;
  return Math.round((partie / total) * 100);
}

/** L'identifiant d'un compte, abrégé pour l'affichage (« 3f2a9c1e… ») : de quoi le retrouver, rien de plus. Pure, testée. */
export function identifiantAbrege(id: string): string {
  return id.length > 8 ? `${id.slice(0, 8)}…` : id;
}

/** Le libellé d'une source d'abonnement. Pure, testée. */
export function libelleSource(source: string | null | undefined): string {
  if (source === "app_store") return "App Store";
  if (source === "play_store") return "Google Play";
  if (source === "manuel") return "Attribué à la main";
  return "—";
}

/** Le mode de connexion d'un compte. Pure, testée. */
export function libelleConnexion(fournisseur: string | null | undefined): string {
  if (fournisseur === "apple") return "Apple";
  if (fournisseur === "google") return "Google";
  if (fournisseur === "email" || !fournisseur) return "E-mail et mot de passe";
  return fournisseur;
}

async function appeler<T>(fonction: string, args: Record<string, unknown> | undefined, convertir: (d: unknown) => T): Promise<Lecture<T>> {
  if (!isSupabaseConfigured) return { etat: "erreur", message: "Supabase n'est pas configuré (mode démo)." };
  try {
    const { data, error } = await getSupabase().rpc(fonction, args);
    if (error) {
      if (estFonctionAbsente(error)) return { etat: "migration" };
      return { etat: "erreur", message: error.message };
    }
    return { etat: "ok", donnees: convertir(data) };
  } catch (e) {
    return { etat: "erreur", message: e instanceof Error ? e.message : "Lecture impossible." };
  }
}

const nombre = (v: unknown) => (typeof v === "number" ? v : Number(v ?? 0) || 0);

export function lireStatistiques(): Promise<Lecture<Statistiques>> {
  return appeler("admin_statistiques", undefined, (d) => {
    const o = (d ?? {}) as Record<string, unknown>;
    const s = {} as Statistiques;
    for (const k of [
      "comptes", "profils_completes", "actifs_7j", "actifs_30j", "pieces_catalogue", "pieces_gelees", "pieces_dressing",
      "autres_tenues_30j", "tenues_portees", "tenues_portees_30j", "looks", "planifications", "valises", "premium_actifs",
    ] as const) s[k] = nombre(o[k]);
    s.comptes_exclus = o.comptes_exclus == null ? null : nombre(o.comptes_exclus);
    s.premium_par_source = Object.fromEntries(Object.entries((o.premium_par_source ?? {}) as Record<string, unknown>).map(([k, v]) => [k, nombre(v)]));
    return s;
  });
}

export function lireInscriptions(semaines = 12): Promise<Lecture<SemaineInscriptions[]>> {
  return appeler("admin_inscriptions", { p_semaines: semaines }, (d) =>
    ((d ?? []) as { semaine: string; inscriptions: unknown }[]).map((r) => ({ semaine: r.semaine, inscriptions: nombre(r.inscriptions) }))
  );
}

export function lireComptes(page: number, recherche: string): Promise<Lecture<CompteResume[]>> {
  return appeler("admin_utilisateurs", { p_page: page, p_recherche: recherche.trim() || null }, (d) =>
    ((d ?? []) as CompteResume[]).map((r) => ({ ...r, pieces_dressing: nombre(r.pieces_dressing), tenues_portees: nombre(r.tenues_portees), total: nombre(r.total) }))
  );
}

export function lireFicheCompte(id: string): Promise<Lecture<FicheCompte | null>> {
  return appeler("admin_utilisateur", { p_id: id }, (d) => (d ? (d as FicheCompte) : null));
}

export function lireRepartitions(): Promise<Lecture<Repartitions>> {
  return appeler("admin_repartitions", undefined, (d) => {
    const o = (d ?? {}) as Record<string, unknown>;
    const table = (v: unknown) => Object.fromEntries(Object.entries((v ?? {}) as Record<string, unknown>).map(([k, n]) => [k, nombre(n)]));
    return { profils: nombre(o.profils), genres: table(o.genres), morphologies: table(o.morphologies), styles: table(o.styles), colorimetries: table(o.colorimetries) };
  });
}

export function lireSuivi(jours = 30): Promise<Lecture<Suivi>> {
  return appeler("admin_suivi", { p_jours: jours }, (d) => {
    const o = (d ?? {}) as Partial<Suivi>;
    return {
      images: {
        total: nombre(o.images?.total),
        reussies: nombre(o.images?.reussies),
        echouees: nombre(o.images?.echouees),
        cout_estime: nombre(o.images?.cout_estime),
      },
      erreurs_images: o.erreurs_images ?? [],
      appels_ia: Object.fromEntries(Object.entries(o.appels_ia ?? {}).map(([k, v]) => [k, nombre(v)])),
      administrateurs: nombre(o.administrateurs),
    };
  });
}

/*
 * LES ERREURS PARTAGÉES (11/12/2026, demandé : « afficher une alerte si jamais plusieurs utilisateurs ont un même message d'erreur, par
 * exemple pas assez de crédit pour détourer une pièce »). Les fonctions serveur notent chaque erreur rendue à l'app (migration 0075,
 * journalErreurs.ts) ; admin_erreurs_groupees les regroupe par fonction et code. Une ALERTE : la même erreur de service reçue par au
 * moins SEUIL_ALERTE comptes distincts. Les erreurs d'usage (limite atteinte, photo illisible, accès Premium) sont comptées, jamais
 * en alerte : plusieurs personnes peuvent les recevoir sans que rien ne soit en panne.
 */
export interface GroupeErreurs {
  fonction: string;
  code: string;
  occurrences: number;
  comptes: number;
  premiere: string;
  derniere: string;
}

export const SEUIL_ALERTE = 2;

/** Les codes qui disent une limite ou une saisie de la personne, pas une panne du service. */
export const CODES_USAGE: ReadonlySet<string> = new Set([
  "quota_atteint", "limite", "trop", "photo_invalide", "photo_refusee", "premium_requis", "non_premium", "non_authentifie", "interdit",
  "champs", "entree", "vide", "introuvable", "methode", "origine", "http_401", "http_403", "http_405",
]);

/** Les erreurs à signaler : service (pas d'usage), reçues par au moins `seuil` comptes. Pure, testée. */
export function alertesErreurs(groupes: readonly GroupeErreurs[], seuil = SEUIL_ALERTE): GroupeErreurs[] {
  return groupes.filter((g) => g.comptes >= seuil && !CODES_USAGE.has(g.code));
}

const FONCTIONS: Record<string, string> = {
  "detourer-photo": "Détourage d'une photo",
  "importer-tenue": "Import d'une tenue",
  "stylist-advice": "L'œil de Capsela",
  "analyze-dressing-photo": "Analyse d'une photo du dressing",
  "conseils-valise": "Conseils de valise",
  "lire-evenement": "Lecture d'un événement",
  "lire-ticket": "Lecture d'un ticket",
  "visuel-article": "Visuel d'un article",
};
const ERREURS: Record<string, string> = {
  credits_epuises: "Crédits du fournisseur épuisés",
  non_configure: "Service non configuré (clé absente)",
  fournisseur_indisponible: "Fournisseur indisponible",
  resultat_invalide: "Réponse du fournisseur inexploitable",
  lecture_indisponible: "Lecture par l'IA indisponible",
  indisponible: "Service indisponible",
  configuration: "Configuration du serveur incomplète",
  config: "Configuration du serveur incomplète",
  quota_atteint: "Limite quotidienne atteinte",
  limite: "Limite atteinte",
  photo_invalide: "Photo illisible ou trop lourde",
  photo_refusee: "Photo refusée par le fournisseur",
  premium_requis: "Réservé à Premium",
  non_premium: "Réservé à Premium",
};

/** Le nom lisible d'une fonction ; son identifiant s'il n'est pas connu. Pure, testée. */
export function libelleFonction(fonction: string): string {
  return FONCTIONS[fonction] ?? fonction;
}

/** Le sens d'un code d'erreur, en clair ; le code lui-même s'il n'est pas connu (« Erreur 502 » pour un statut). Pure, testée. */
export function libelleErreur(code: string): string {
  if (ERREURS[code]) return ERREURS[code];
  const http = /^http_(\d{3})$/.exec(code);
  return http ? `Erreur ${http[1]}` : code;
}

export function lireErreursGroupees(heures = 24): Promise<Lecture<GroupeErreurs[]>> {
  return appeler("admin_erreurs_groupees", { p_heures: heures }, (d) =>
    (Array.isArray(d) ? d : []).map((g) => {
      const o = (g ?? {}) as Partial<GroupeErreurs>;
      return { fonction: String(o.fonction ?? ""), code: String(o.code ?? ""), occurrences: nombre(o.occurrences), comptes: nombre(o.comptes), premiere: String(o.premiere ?? ""), derniere: String(o.derniere ?? "") };
    })
  );
}

/**
 * MARQUER UN COMPTE DE TEST (16/12/2026, demandé : « exclus les comptes administrateurs et de test ») : la table `comptes_test`
 * (migration 0076), écrite par un administrateur seulement. Le compte reste dans la liste ; il sort des chiffres de la vue d'ensemble.
 */
export async function marquerCompteTest(id: string, test: boolean): Promise<{ ok: true } | { ok: false; erreur: string }> {
  if (!isSupabaseConfigured) return { ok: false, erreur: "Supabase n'est pas configuré (mode démo)." };
  try {
    const table = getSupabase().from("comptes_test");
    const { error } = test ? await table.upsert({ user_id: id }, { onConflict: "user_id", ignoreDuplicates: true }) : await table.delete().eq("user_id", id);
    if (error) return { ok: false, erreur: estFonctionAbsente(error) || /comptes_test/.test(error.message) ? "Migration 0076 à exécuter." : error.message };
    return { ok: true };
  } catch {
    return { ok: false, erreur: "Écriture impossible. Vérifie ta connexion." };
  }
}

