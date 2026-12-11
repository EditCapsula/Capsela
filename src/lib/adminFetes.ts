import type { CatalogItem } from "./catalog";
import { styleFit } from "./capsule";
import {
  AMBIANCES_FETES,
  EDITION_FETES_ACTIVE,
  ambiancesDeLaPiece,
  editionFetesOuverte,
  estMotifDiscret,
  estPullDeNoelAFond,
  type CleAmbiance,
} from "./editionFetes";
import { STYLE_ID_TO_CATALOG_LABEL, exposedStyleIds, styleLabel, type Gender } from "./profile";
import { getSupabase, isSupabaseConfigured } from "./supabase";
import { estDansLUnivers } from "./univers";
import { VESTIAIRE_ID_OFFSET, rowToCatalogItem, type VestiaireRow } from "./vestiaire";

/*
 * L'ÉDITION FÊTES DANS L'ADMINISTRATION (11/12/2026, demandé : « tu fais l'administration aussi », après le parcours Fêtes et « Oui, à
 * fond ! » réservé aux vrais pulls de Noël). Ce que l'édition peut proposer, lu dans le catalogue avec les MÊMES règles que l'écran
 * (editionFetes.ts) : l'ambiance d'une pièce et son motif de Noël se lisent sur son nom, son sous-type et sa matière. Les pièces gelées
 * sont comptées à part : invisibles dans l'app, elles n'entrent dans aucun look tant qu'elles ne sont pas validées.
 * Rien n'est inventé : aucun chiffre d'usage de l'édition n'est enregistré par l'app, donc aucun n'est montré.
 */

export type MotifPull = "a_fond" | "discret";

export interface PieceDeFeteAdmin {
  /** L'id de la base (sans le décalage de l'app). */
  id: number;
  item: CatalogItem;
  gelee: boolean;
  ambiances: CleAmbiance[];
  /** Pour un pull : son motif de Noël, à fond (rennes, sapin…) ou discret (jacquard, flocons…). */
  motif: MotifPull | null;
}

/** Le motif de Noël d'un pull, null pour une autre pièce. Mêmes règles que l'écran. Pure, testée. */
export function motifDuPull(it: CatalogItem): MotifPull | null {
  if (it.cat !== "pull") return null;
  if (estPullDeNoelAFond(it)) return "a_fond";
  if (estMotifDiscret(it)) return "discret";
  return null;
}

/** Les pièces de fête parmi celles lues (gelées comprises), avec leurs ambiances et leur motif. Pure, testée. */
export function piecesDeFeteAdmin(pieces: readonly { item: CatalogItem; gelee: boolean }[]): PieceDeFeteAdmin[] {
  return pieces
    .map(({ item, gelee }) => ({ id: item.id - VESTIAIRE_ID_OFFSET, item, gelee, ambiances: ambiancesDeLaPiece(item), motif: motifDuPull(item) }))
    .filter((p) => p.ambiances.length > 0);
}

export interface LigneCouverture {
  style: string;
  libelle: string;
  /** Pièces visibles dans l'app, par ambiance ; une pièce peut compter dans deux ambiances. */
  parAmbiance: Record<CleAmbiance, number>;
  pullsDiscrets: number;
  pullsAFond: number;
  /** Pièces de fête de ce style encore gelées. */
  gelees: number;
}

const ZERO = (): Record<CleAmbiance, number> => ({ elegance: 0, festive: 0, noel: 0 });

/** Par style exposé du genre : ce que l'édition peut tirer du catalogue (univers déclaré + style), comme piecesDeFete. Pure, testée. */
export function couverture(pieces: readonly PieceDeFeteAdmin[], genre: Gender): LigneCouverture[] {
  const univers = pieces.filter((p) => estDansLUnivers(p.item, genre));
  return exposedStyleIds(genre).map((style) => {
    const du = univers.filter((p) => styleFit(p.item, STYLE_ID_TO_CATALOG_LABEL[style]));
    const visibles = du.filter((p) => !p.gelee);
    const parAmbiance = ZERO();
    for (const p of visibles) for (const a of p.ambiances) parAmbiance[a]++;
    return {
      style,
      libelle: styleLabel(style, genre),
      parAmbiance,
      pullsDiscrets: visibles.filter((p) => p.motif === "discret").length,
      pullsAFond: visibles.filter((p) => p.motif === "a_fond").length,
      gelees: du.length - visibles.length,
    };
  });
}

/**
 * « Oui, à fond ! » est-il proposé pour ce genre, par le catalogue seul ? Comme pullDeNoelAFondDisponible sans dressing : un pull de Noël
 * à fond visible, de n'importe quel style (piecesDeFete prend alors ceux du genre). Pure, testée.
 */
export function aFondProposeParLeCatalogue(pieces: readonly PieceDeFeteAdmin[], genre: Gender): boolean {
  return pieces.some((p) => !p.gelee && p.motif === "a_fond" && estDansLUnivers(p.item, genre));
}

/** L'état de l'édition à une date : l'interrupteur du code et la période (1er décembre – 2 janvier). */
export function etatEdition(date: Date): { active: boolean; ouverte: boolean } {
  return { active: EDITION_FETES_ACTIVE, ouverte: editionFetesOuverte(date) };
}

export const LIBELLES_AMBIANCES: Record<CleAmbiance, string> = Object.fromEntries(AMBIANCES_FETES.map((a) => [a.cle, a.titre])) as Record<CleAmbiance, string>;

/** Tout le catalogue, gelées comprises, par pages de 1 000 (comme fetchVestiaireUniversel). [] si la lecture échoue. */
export async function lireCatalogueComplet(): Promise<{ item: CatalogItem; gelee: boolean }[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const lignes: VestiaireRow[] = [];
    for (let debut = 0; ; debut += 1000) {
      const { data, error } = await getSupabase().from("vestiaire_universel").select("*").order("id", { ascending: true }).range(debut, debut + 999);
      if (error || !data) return [];
      lignes.push(...(data as VestiaireRow[]));
      if (data.length < 1000) break;
    }
    return lignes.flatMap((r) => {
      const item = rowToCatalogItem(r);
      return item ? [{ item, gelee: (r as { frozen?: boolean | null }).frozen === true }] : [];
    });
  } catch {
    return [];
  }
}
