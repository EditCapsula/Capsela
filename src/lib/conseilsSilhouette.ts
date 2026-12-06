/**
 * CE QUE CAPSELA PRIVILÉGIE ET ÉVITE, SILHOUETTE PAR SILHOUETTE (06/12/2026, demandé sur le résultat du quiz : « afficher des éléments en
 * lien avec la silhouette obtenue, ce qu'il faut privilégier et éviter — on a tout ça déjà dans le moteur »).
 *
 * Chaque phrase dit une règle QUE LE MOTEUR APPLIQUE (règle du projet : une phrase qui affirme quelque chose doit être vraie dans le code) :
 *   · la capsule, pour A et V : valeurDirection (capsule.ts) — volume aux épaules ou aux hanches, selon la silhouette ;
 *   · les tenues : scoreMorphoV2 (garmentEffect.ts) — le différentiel haut / bas (A, V), la taille marquée (H), le garde-fou de
 *     volume (X / 8) ;
 *   · la silhouette ronde (pomme) : FAVORISES et bonusSilhouetteRonde (silhouetteRonde.ts) — les lignes verticales, pas deux pièces
 *     amples ensemble.
 * Les phrases parlent des VÊTEMENTS, jamais du corps : aucun message morphologique négatif, aucun des mots interdits (testé).
 */
export interface ConseilsSilhouette {
  privilegier: string[];
  eviter: string[];
}

export const CONSEILS_SILHOUETTE: Record<string, ConseilsSilhouette> = {
  // Poire (A) : valeurDirection et scoreMorphoV2 — du volume aux épaules plutôt qu'aux hanches.
  f_poire: {
    privilegier: ["Des hauts qui structurent les épaules : blazers, vestes structurées, encolures ouvertes.", "Des bas droits ou fluides, sans volume aux hanches."],
    eviter: ["Les tenues qui ajoutent du volume aux hanches sans en donner aux épaules."],
  },
  // Triangle inversé (V) : l'inverse — du volume en bas plutôt qu'aux épaules.
  f_triangle_inverse: {
    privilegier: ["Des bas qui ont du volume : pantalons larges ou évasés, jupes trapèze.", "Des hauts souples, sans épaules marquées."],
    eviter: ["Les tenues qui ajoutent du volume aux épaules sans en donner en bas."],
  },
  // Rectangle (H) : scoreMorphoV2 — la taille, zone la plus marquée de la tenue.
  f_rectangle: {
    privilegier: ["Les pièces qui marquent la taille : ceinturées, portefeuille, cintrées."],
    eviter: ["Les tenues où le volume prend le dessus sur la taille."],
  },
  // Sablier (X / 8) : scoreMorphoV2 — un garde-fou seulement, le volume maximal en haut et en bas à la fois.
  f_sablier: {
    privilegier: ["Des volumes mesurés en haut comme en bas, qui laissent la taille visible."],
    eviter: ["Les tenues très amples en haut et en bas à la fois."],
  },
  // Silhouette ronde (pomme) : FAVORISES.f_pomme et bonusSilhouetteRonde — des lignes verticales, pas deux pièces amples.
  f_pomme: {
    privilegier: ["Des lignes verticales : encolures en V ou ouvertes, vestes et gilets portés ouverts, manteaux droits.", "Des bas droits, larges ou évasés, dans des matières qui tombent bien."],
    eviter: ["Plusieurs pièces amples dans la même tenue."],
  },
};
