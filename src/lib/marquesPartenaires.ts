/**
 * LA MARQUE DES PIÈCES PARTENAIRES (06/12/2026, demandé : « est-ce que tu as affiché la marque du sac ? », puis validé). Déduite du lien
 * d'affiliation : l'identifiant du marchand chez Awin (`awinmid`) donne son nom. Aucune colonne, aucune migration ; un nouveau
 * partenaire = une ligne ici. Lue par vestiaire.ts, seulement tant que la pièce est en stock (comme sa photo et « Acheter »).
 */
export const MARQUES_AWIN: Readonly<Record<string, string>> = {
  "116483": "Mac Alyster",
};

/** Le nom du marchand d'un lien d'affiliation Awin ; undefined pour un autre lien, ou un marchand inconnu ici. */
export function marqueDuLien(lien: string | null | undefined): string | undefined {
  if (!lien) return undefined;
  try {
    const u = new URL(lien.trim());
    if (!/(^|\.)awin1\.com$/.test(u.hostname)) return undefined;
    return MARQUES_AWIN[u.searchParams.get("awinmid") ?? ""];
  } catch {
    return undefined;
  }
}
