import { useSyncExternalStore } from "react";
import { getSupabase, isSupabaseConfigured } from "./supabase";
import { ligneValide, type LigneTexte, type TypeTexte } from "./textesApp";

/*
 * LA LECTURE ET L'ÉCRITURE DES TEXTES DE L'APP (03/12/2026, migration 0071, textesApp.ts). Les lignes visibles sont gardées sur
 * l'appareil : l'écran de chargement les lit avant toute requête, et l'app les relit une fois par lancement. Les lectures échouent en
 * douceur (null : l'app garde les textes de son code) ; les écritures renvoient le message à afficher.
 */

export const CLE_TEXTES_APP = "capsela.textesApp";
const COLONNES = "id, type, rubrique, ordre, titre, texte, titre_en, texte_en, visible";

/** Les lignes gardées sur l'appareil au dernier lancement ; null s'il n'y en a pas. */
export function textesGardes(): LigneTexte[] | null {
  try {
    const brut = localStorage.getItem(CLE_TEXTES_APP);
    if (!brut) return null;
    const lignes = JSON.parse(brut) as unknown;
    return Array.isArray(lignes) ? lignes.filter(ligneValide) : null;
  } catch {
    return null;
  }
}

let courantes: LigneTexte[] | null | undefined;
const abonnes = new Set<() => void>();
const lire = () => {
  if (courantes === undefined) courantes = typeof window === "undefined" ? null : textesGardes();
  return courantes;
};
const abonner = (f: () => void) => {
  abonnes.add(f);
  return () => {
    abonnes.delete(f);
  };
};

/** Les lignes connues (gardées, puis relues) : les écrans qui affichent un texte modifiable s'y abonnent. */
export function useTextesApp(): LigneTexte[] | null {
  return useSyncExternalStore(abonner, lire, () => null);
}

/** Lit la table. `toutes` : aussi les lignes masquées (un administrateur seulement, la base filtre sinon). */
export async function lireTextesApp(toutes = false): Promise<LigneTexte[] | null> {
  if (!isSupabaseConfigured) return null;
  try {
    let requete = getSupabase().from("textes_app").select(COLONNES);
    if (!toutes) requete = requete.eq("visible", true);
    const { data, error } = await requete.order("type").order("ordre");
    if (error || !data) return null;
    return (data as unknown[]).filter(ligneValide);
  } catch {
    return null;
  }
}

/** Relit les textes visibles et les garde sur l'appareil. Appelé une fois au lancement (App.tsx) et après chaque modification. */
export async function actualiserTextesApp(): Promise<void> {
  const lignes = await lireTextesApp(false);
  if (!lignes) return;
  courantes = lignes;
  try {
    localStorage.setItem(CLE_TEXTES_APP, JSON.stringify(lignes));
  } catch {
    // Stockage indisponible : les textes valent pour cette session.
  }
  abonnes.forEach((f) => f());
}

export interface TexteSaisi {
  type: TypeTexte;
  rubrique: string | null;
  ordre: number;
  titre: string | null;
  texte: string;
  titre_en: string | null;
  texte_en: string | null;
  visible: boolean;
}

const nettoyer = (t: TexteSaisi) => ({
  type: t.type,
  rubrique: t.type === "aide" ? t.rubrique?.trim() || null : null,
  ordre: Math.round(t.ordre),
  titre: t.type === "aide" ? t.titre?.trim() || null : null,
  texte: t.texte.trim(),
  titre_en: t.type === "aide" ? t.titre_en?.trim() || null : null,
  texte_en: t.texte_en?.trim() || null,
  visible: t.visible,
});

async function auteur(): Promise<string | null> {
  try {
    return (await getSupabase().auth.getUser()).data.user?.id ?? null;
  } catch {
    return null;
  }
}

/** Enregistre une ligne : la modifie (id connu) ou l'ajoute. */
export async function enregistrerTexte(id: number | null, saisi: TexteSaisi): Promise<{ ok: true } | { ok: false; erreur: string }> {
  try {
    const ligne = { ...nettoyer(saisi), modifie_le: new Date().toISOString(), modifie_par: await auteur() };
    const requete = id == null ? getSupabase().from("textes_app").insert(ligne) : getSupabase().from("textes_app").update(ligne).eq("id", id);
    const { data, error } = await requete.select("id");
    if (error) return { ok: false, erreur: /textes_app/.test(error.message) && /exist/.test(error.message) ? "La table des textes n'existe pas encore : exécute la migration 0071." : `La base a refusé : ${error.message}` };
    if (!(data as unknown[] | null)?.length) return { ok: false, erreur: "Rien n'a été enregistré : droits d'administration manquants." };
    void actualiserTextesApp();
    return { ok: true };
  } catch {
    return { ok: false, erreur: "Le texte n'a pas pu être envoyé." };
  }
}
