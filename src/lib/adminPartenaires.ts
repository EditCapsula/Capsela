import { computeDefaultCapsule, raisonHorsCapsule, representativeWeatherFor, styleFit, type RaisonHorsCapsule } from "./capsule";
import type { CatalogItem } from "./catalog";
import { marqueDuLien } from "./marquesPartenaires";
import { EMPTY_PROFILE, STYLE_ID_TO_CATALOG_LABEL, exposedStyleIds, styleLabel, type Gender, type StyleId } from "./profile";
import { getSupabase, isSupabaseConfigured } from "./supabase";
import { VESTIAIRE_ID_OFFSET } from "./vestiaire";
import type { CapsuleSeason } from "./types";

/*
 * LES PIÈCES PARTENAIRES DANS L'ADMINISTRATION (11/12/2026, demandé : « dans l'administration j'aimerais voir les pièces des partenaires
 * et où elles s'affichent »). Pour chaque pièce dont le lien est un lien d'affiliation : sa marque (marquesPartenaires.ts), son stock
 * (affiliation_disponible, relu chaque matin, docs/stock-affiliation.md), et les CAPSULES DE RÉFÉRENCE où elle entre.
 *
 * Capsule de référence : celle que calcule l'app (computeDefaultCapsule, la stratégie de production) pour un profil qui n'a qu'un style,
 * aucune couleur ni colorimétrie ni silhouette, à la météo représentative de la saison. C'est une mesure, pas la capsule d'une personne :
 * celle d'une utilisatrice dépend aussi de ses couleurs, de sa colorimétrie, de sa silhouette ou de ses coupes. L'écran le dit.
 * Rien n'est inventé : aucune statistique d'affichage ni de clic n'est enregistrée par l'app, donc aucune n'est montrée.
 */

export const SAISONS: readonly CapsuleSeason[] = ["Printemps", "Été", "Automne", "Hiver"];

/** Une pièce partenaire telle que la base la décrit (lecture directe : épuisées et gelées comprises). */
export interface PiecePartenaire {
  id: number;
  name: string;
  genre: string | null;
  category: string | null;
  url_image: string | null;
  affiliate_image_url: string | null;
  lien_affiliation: string;
  affiliation_disponible: boolean | null;
  frozen: boolean | null;
}

/** La marque d'un lien d'affiliation ; « Autre lien » quand ce n'est pas un marchand Awin connu. Pure, testée. */
export function marqueDePiece(lien: string): string {
  return marqueDuLien(lien) ?? "Autre lien";
}

/** L'état d'une pièce, dans l'ordre où il se lit : gelée (invisible dans l'app), épuisée (sans lien), en stock. Pure, testée. */
export function etatPiece(p: Pick<PiecePartenaire, "frozen" | "affiliation_disponible">): "gelee" | "epuisee" | "en_stock" {
  if (p.frozen) return "gelee";
  if (p.affiliation_disponible === false) return "epuisee";
  return "en_stock";
}

/** Les pièces regroupées par marque, marques et pièces triées par nom. Pure, testée. */
export function parMarque(pieces: readonly PiecePartenaire[]): { marque: string; pieces: PiecePartenaire[] }[] {
  const groupes = new Map<string, PiecePartenaire[]>();
  for (const p of pieces) {
    const m = marqueDePiece(p.lien_affiliation);
    groupes.set(m, [...(groupes.get(m) ?? []), p]);
  }
  return [...groupes.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "fr"))
    .map(([marque, ps]) => ({ marque, pieces: [...ps].sort((x, y) => x.name.localeCompare(y.name, "fr")) }));
}

export interface Presence {
  genre: Gender;
  style: StyleId;
  saison: CapsuleSeason;
}

/** Les genres dont les capsules peuvent recevoir une pièce : les deux pour une pièce unisexe. */
const genresDe = (genre: string | null): Gender[] => (genre === "homme" ? ["homme"] : genre === "femme" ? ["femme"] : ["femme", "homme"]);

/**
 * Les capsules de référence où entre chacune des pièces `ids`, calculées sur `pool` (le catalogue visible de l'app). Une capsule par
 * genre × style exposé × saison. Pure (le pool est passé), testée.
 */
export function presenceEnCapsules(pieces: readonly Pick<PiecePartenaire, "id" | "genre">[], pool: readonly CatalogItem[]): Map<number, Presence[]> {
  const resultat = new Map<number, Presence[]>(pieces.map((p) => [p.id, []]));
  const genres = new Set(pieces.flatMap((p) => genresDe(p.genre)));
  for (const genre of genres) {
    const visees = pieces.filter((p) => genresDe(p.genre).includes(genre)).map((p) => p.id);
    if (!visees.length) continue;
    for (const style of exposedStyleIds(genre)) {
      const profil = { ...EMPTY_PROFILE, gender: genre, styles: [style] };
      for (const saison of SAISONS) {
        const capsule = computeDefaultCapsule(profil, representativeWeatherFor(saison), [], saison, [...pool]);
        // Les pièces du catalogue portent dans l'app l'id de la base décalé de VESTIAIRE_ID_OFFSET (vestiaire.ts) ; `pieces` porte l'id de la base.
        const dedans = new Set(capsule.map((i) => (i.id >= VESTIAIRE_ID_OFFSET ? i.id - VESTIAIRE_ID_OFFSET : i.id)));
        for (const id of visees) if (dedans.has(id)) resultat.get(id)!.push({ genre, style, saison });
      }
    }
  }
  return resultat;
}

/** « Casual chic : Automne, Hiver » — une ligne par style, saisons dans l'ordre de l'année. Pure, testée. */
export function resumerPresence(presences: readonly Presence[]): string[] {
  const parStyle = new Map<string, { libelle: string; saisons: Set<CapsuleSeason> }>();
  for (const p of presences) {
    const cle = `${p.genre}:${p.style}`;
    const libelle = `${styleLabel(p.style, p.genre)}${presences.some((x) => x.genre !== p.genre) ? ` (${p.genre})` : ""}`;
    const e = parStyle.get(cle) ?? { libelle, saisons: new Set<CapsuleSeason>() };
    e.saisons.add(p.saison);
    parStyle.set(cle, e);
  }
  return [...parStyle.values()].map((e) => `${e.libelle} : ${SAISONS.filter((s) => e.saisons.has(s)).join(", ")}`);
}

/** Les pièces dont le lien est rempli, lues dans la base (gelées et épuisées comprises). [] si la lecture échoue. */
export async function lirePiecesPartenaires(): Promise<PiecePartenaire[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const { data, error } = await getSupabase()
      .from("vestiaire_universel")
      .select("id, name, genre, category, url_image, affiliate_image_url, lien_affiliation, affiliation_disponible, frozen")
      .not("lien_affiliation", "is", null)
      .order("id", { ascending: true });
    if (error || !data) return [];
    return (data as PiecePartenaire[]).filter((p) => typeof p.lien_affiliation === "string" && p.lien_affiliation.trim() !== "");
  } catch {
    return [];
  }
}

export interface LigneExplication {
  style: StyleId;
  libelle: string;
  saison: CapsuleSeason;
  raison: RaisonHorsCapsule;
}

/**
 * POURQUOI ELLE N'ENTRE PAS (12/12/2026) : pour chaque style que la pièce DÉCLARE (exposé pour son genre) et chaque saison, la raison
 * rendue par raisonHorsCapsule — le même calcul que la capsule. Les styles non déclarés sont rendus à part : la pièce n'y concourt pas.
 * Pure (le pool est passé).
 */
export function expliquerPiece(piece: CatalogItem, pool: readonly CatalogItem[]): { lignes: LigneExplication[]; stylesNonDeclares: string[] } {
  const lignes: LigneExplication[] = [];
  const stylesNonDeclares: string[] = [];
  for (const genre of genresDe(piece.genre === "unisexe" ? null : piece.genre)) {
    for (const style of exposedStyleIds(genre)) {
      const libelle = styleLabel(style, genre);
      if (!styleFit(piece, STYLE_ID_TO_CATALOG_LABEL[style])) {
        stylesNonDeclares.push(libelle);
        continue;
      }
      const profil = { ...EMPTY_PROFILE, gender: genre, styles: [style] };
      for (const saison of SAISONS) lignes.push({ style, libelle, saison, raison: raisonHorsCapsule(piece, profil, saison, [...pool]) });
    }
  }
  return { lignes, stylesNonDeclares: [...new Set(stylesNonDeclares)] };
}

/** La raison en une phrase, pour l'écran. Pure, testée. */
export function phraseRaison(r: RaisonHorsCapsule, nomDe: (it: CatalogItem) => string = (it) => it.name): string {
  switch (r.type) {
    case "dans_la_capsule":
      return "Dans la capsule.";
    case "univers":
      return "Pièce de l'autre univers (genre).";
    case "soleil":
      return "Ne se justifie que par temps ensoleillé : écartée hors été.";
    case "maille_ete":
      return "Maille fermée : pas de pull dans la capsule d'été (arbitrage du 31/08/2026).";
    case "saison":
      return `Hors saison : cette capsule prend les pièces ${r.attendue === "Printemps / Été" ? "printemps-été" : "automne-hiver"}.`;
    case "temperature":
      return `Météo : la saison est comptée à ${r.temperature}°, la pièce est bornée ${r.min != null ? `dès ${r.min}°` : ""}${r.min != null && r.max != null ? " et " : ""}${r.max != null ? `jusqu'à ${r.max}°` : ""}.`;
    case "style":
      return "Style non déclaré.";
    case "battue":
      return r.retenues.length
        ? `Battue dans sa famille (${r.famille}) par : ${r.retenues.map(nomDe).join(", ")}.`
        : `Battue dans sa famille (${r.famille}).`;
  }
}
