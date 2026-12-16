import { getSupabase, isSupabaseConfigured } from "./supabase";
import { COLONNES_MODIFIABLES, type ValeursArticle } from "./adminCatalogueValeurs";
import type { ArticleCatalogue } from "./adminCatalogueFiltres";

/**
 * L'ADMINISTRATION DU CATALOGUE DEPUIS L'APP (01/12/2026, demandé : « pour ne plus être dépendante de toi sur le développement »).
 * Migration 0070 : la table `administrateurs` (les comptes autorisés, ajoutés à la main), `est_administrateur()`, la modification de
 * `vestiaire_universel` et de `versions_app` réservée à ces comptes, et `journal_catalogue` (chaque modification, avant / après).
 *
 * Avant la migration, ou pour un compte qui n'est pas dans la liste, rien n'est ouvert : `estAdministrateur` vaut faux, l'entrée de
 * l'écran ne s'affiche pas, et la base refuserait de toute façon chaque écriture. Les lectures échouent en douceur ([] / null) ; les
 * écritures renvoient le message à afficher, jamais un échec tu.
 */

export interface ArticleAdmin extends ValeursArticle {
  id: number;
  category: string | null;
  sous_type: string | null;
  url_image: string | null;
  affiliate_image_url: string | null;
}

export interface EntreeJournal {
  id: number;
  modifie_le: string;
  avant: Record<string, unknown>;
  apres: Record<string, unknown>;
}

export interface VersionPubliee {
  plateforme: "android" | "ios";
  version: string;
  numero: number;
  url: string | null;
  mise_a_jour_le: string | null;
}

const COLONNES_LUES = ["id", "category", "sous_type", "url_image", "affiliate_image_url", ...COLONNES_MODIFIABLES].join(", ");

/** Le compte connecté est-il administrateur ? Faux sans Supabase, avant la migration 0070, ou en cas d'échec. */
export async function estAdministrateur(): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  try {
    const { data, error } = await getSupabase().rpc("est_administrateur");
    return !error && data === true;
  } catch {
    return false;
  }
}

/** Les pièces du catalogue dont le nom contient le texte, ou dont l'id est ce nombre (30 au plus, par nom). */
export async function chercherArticles(texte: string): Promise<ArticleAdmin[]> {
  const t = texte.trim();
  if (!t) return [];
  try {
    const requete = getSupabase().from("vestiaire_universel").select(COLONNES_LUES);
    const parId = /^\d+$/.test(t);
    const { data, error } = await (parId ? requete.eq("id", Number(t)) : requete.ilike("name", `%${t.replace(/[%_]/g, "")}%`))
      .order("name", { ascending: true })
      .limit(30);
    if (error || !data) return [];
    return data as unknown as ArticleAdmin[];
  } catch {
    return [];
  }
}

/**
 * Tout le catalogue pour les filtres du module Pièces (16/12/2026, adminCatalogueFiltres.ts), gelées comprises, par pages de 1 000
 * (la limite d'une lecture Supabase). null si la lecture échoue : l'écran le dit, au lieu d'afficher un catalogue vide.
 */
export async function lireCatalogueAdmin(): Promise<ArticleCatalogue[] | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const lignes: ArticleCatalogue[] = [];
    for (let debut = 0; ; debut += 1000) {
      const { data, error } = await getSupabase()
        .from("vestiaire_universel")
        .select(`${COLONNES_LUES}, frozen`)
        .order("id", { ascending: true })
        .range(debut, debut + 999);
      if (error || !data) return null;
      lignes.push(...(data as unknown as ArticleCatalogue[]));
      if (data.length < 1000) break;
    }
    return lignes;
  } catch {
    return null;
  }
}

/** Une pièce, relue telle qu'elle est en base. */
export async function lireArticle(id: number): Promise<ArticleAdmin | null> {
  try {
    const { data, error } = await getSupabase().from("vestiaire_universel").select(COLONNES_LUES).eq("id", id).maybeSingle();
    if (error || !data) return null;
    return data as unknown as ArticleAdmin;
  } catch {
    return null;
  }
}

/**
 * Enregistre les colonnes changées (et elles seules). Le déclencheur de la migration 0070 note l'avant et l'après dans le journal.
 * Renvoie la pièce relue, ou le message d'échec. Aucune ligne modifiée (compte non administrateur : la base filtre) est un échec.
 */
export async function modifierArticle(id: number, valeurs: Partial<ValeursArticle>): Promise<{ ok: true; article: ArticleAdmin } | { ok: false; erreur: string }> {
  const propres = Object.fromEntries(Object.entries(valeurs).filter(([c]) => (COLONNES_MODIFIABLES as readonly string[]).includes(c)));
  if (!Object.keys(propres).length) return { ok: false, erreur: "Rien à enregistrer." };
  try {
    const { data, error } = await getSupabase().from("vestiaire_universel").update(propres).eq("id", id).select(COLONNES_LUES);
    if (error) return { ok: false, erreur: `La base a refusé la modification : ${error.message}` };
    const ligne = (data as unknown as ArticleAdmin[] | null)?.[0];
    if (!ligne) return { ok: false, erreur: "Aucune pièce modifiée : ce compte n'a pas les droits d'administration, ou la migration 0070 n'est pas exécutée." };
    return { ok: true, article: ligne };
  } catch {
    return { ok: false, erreur: "La modification n'a pas pu être envoyée. Vérifie ta connexion." };
  }
}

/** Le compte connecté (pour signer une entrée du journal). */
async function compteConnecte(): Promise<string | null> {
  try {
    const { data } = await getSupabase().auth.getUser();
    return data.user?.id ?? null;
  } catch {
    return null;
  }
}

/** Note dans le journal un changement que le déclencheur ne voit pas (une image régénérée par la fonction serveur). Jamais bloquant. */
async function noterAuJournal(id: number, avant: Record<string, unknown>, apres: Record<string, unknown>): Promise<void> {
  const moi = await compteConnecte();
  if (!moi) return;
  try {
    await getSupabase().from("journal_catalogue").insert({ article_id: id, modifie_par: moi, avant, apres });
  } catch {
    // Le journal ne bloque jamais la régénération.
  }
}

/**
 * Régénère l'image d'une pièce (generate-catalog-image, `force_regenerate` : accepté pour un compte administrateur depuis le
 * 01/12/2026). L'ancienne image n'est pas supprimée du stockage : son adresse est gardée dans le journal, pour y revenir.
 */
export async function regenererImage(article: ArticleAdmin): Promise<{ ok: true; url: string } | { ok: false; erreur: string }> {
  try {
    const { data, error } = await getSupabase().functions.invoke("generate-catalog-image", { body: { item_id: article.id, force_regenerate: true } });
    if (error) return { ok: false, erreur: "La génération a échoué. Réessaie dans un moment." };
    const url = (data as { image_url?: string | null } | null)?.image_url ?? null;
    if (!url) return { ok: false, erreur: "La génération est en cours ou n'a rien rendu. Rouvre la pièce dans un moment." };
    if (url !== article.url_image) await noterAuJournal(article.id, { url_image: article.url_image }, { url_image: url });
    return { ok: true, url };
  } catch {
    return { ok: false, erreur: "La génération n'a pas pu être demandée. Vérifie ta connexion." };
  }
}

/** Revient à une image précédente (son adresse, lue dans le journal). Le déclencheur note le retour. */
export async function restaurerImage(id: number, url: string): Promise<{ ok: true } | { ok: false; erreur: string }> {
  try {
    const { data, error } = await getSupabase().from("vestiaire_universel").update({ url_image: url }).eq("id", id).select("id");
    if (error) return { ok: false, erreur: `La base a refusé : ${error.message}` };
    if (!(data as unknown[] | null)?.length) return { ok: false, erreur: "Aucune pièce modifiée : droits d'administration manquants." };
    return { ok: true };
  } catch {
    return { ok: false, erreur: "Le retour à l'image précédente n'a pas pu être envoyé." };
  }
}

/** Les dernières modifications d'une pièce, la plus récente d'abord. [] avant la migration ou en cas d'échec. */
export async function lireJournal(id: number): Promise<EntreeJournal[]> {
  try {
    const { data, error } = await getSupabase()
      .from("journal_catalogue")
      .select("id, modifie_le, avant, apres")
      .eq("article_id", id)
      .order("modifie_le", { ascending: false })
      .limit(20);
    if (error || !data) return [];
    return data as EntreeJournal[];
  } catch {
    return [];
  }
}

/** Les versions publiées dans les stores (migration 0065), une par plateforme. */
export async function lireVersions(): Promise<VersionPubliee[]> {
  try {
    const { data, error } = await getSupabase().from("versions_app").select("plateforme, version, numero, url, mise_a_jour_le");
    if (error || !data) return [];
    return data as VersionPubliee[];
  } catch {
    return [];
  }
}

/**
 * Annonce une nouvelle version d'une plateforme : la notification « mise à jour disponible » part chez celles qui ont un numéro plus
 * petit (miseAJour.ts). Écrit la ligne de la plateforme, l'URL déjà enregistrée est gardée si aucune n'est donnée.
 */
export async function enregistrerVersion(
  plateforme: "android" | "ios",
  version: string,
  numero: number,
  url: string | null
): Promise<{ ok: true } | { ok: false; erreur: string }> {
  if (!version.trim() || !Number.isInteger(numero) || numero <= 0) return { ok: false, erreur: "Indique un nom de version et un numéro de build entier." };
  try {
    const ligne: Record<string, unknown> = { plateforme, version: version.trim(), numero, mise_a_jour_le: new Date().toISOString() };
    if (url?.trim()) ligne.url = url.trim();
    const { data, error } = await getSupabase().from("versions_app").upsert(ligne, { onConflict: "plateforme" }).select("plateforme");
    if (error) return { ok: false, erreur: `La base a refusé : ${error.message}` };
    if (!(data as unknown[] | null)?.length) return { ok: false, erreur: "Aucune version enregistrée : droits d'administration manquants." };
    return { ok: true };
  } catch {
    return { ok: false, erreur: "La version n'a pas pu être envoyée." };
  }
}
