/**
 * LE QUIZ SILHOUETTE (06/12/2026, demandé : une carte « Je ne sais pas » à l'écran Silhouette, qui mène à un quiz pour la définir ;
 * questions et résultat validés par la propriétaire le même jour). Deux ou trois questions sur des traits DÉCLARÉS — jamais une photo
 * (règle du projet) —, dans le vocabulaire des descriptions de l'étape (MORPHO_HINTS) : aucune réponse n'est présentée comme meilleure
 * qu'une autre.
 *
 *   1. Les épaules par rapport aux hanches : plus larges → triangle inversé ; plus étroites → poire ; à peu près pareilles → 2.
 *   2. La taille : bien marquée → sablier ; peu marquée → 3.
 *   3. L'ensemble : plutôt fine et droite → rectangle ; plutôt ronde et régulière → pomme.
 */
export type QuestionQuiz = "epaules" | "taille" | "ensemble";

export interface Reponse {
  valeur: string;
  libelle: string;
}

export const QUESTIONS_QUIZ: Record<QuestionQuiz, { titre: string; reponses: Reponse[] }> = {
  epaules: {
    titre: "Tes épaules, par rapport à tes hanches ?",
    reponses: [
      { valeur: "plus_larges", libelle: "Plus larges" },
      { valeur: "pareilles", libelle: "À peu près de la même largeur" },
      { valeur: "plus_etroites", libelle: "Plus étroites" },
    ],
  },
  taille: {
    titre: "Ta taille ?",
    reponses: [
      { valeur: "marquee", libelle: "Bien marquée" },
      { valeur: "peu_marquee", libelle: "Peu marquée" },
    ],
  },
  ensemble: {
    titre: "Ta silhouette dans son ensemble ?",
    reponses: [
      { valeur: "fine", libelle: "Plutôt fine et droite" },
      { valeur: "ronde", libelle: "Plutôt ronde et régulière" },
    ],
  },
};

export type EtatQuiz = { question: QuestionQuiz } | { resultat: string };

/** L'état suivant après une réponse : la question d'après, ou la silhouette (clé de MORPHOLOGIES). */
export function repondre(question: QuestionQuiz, valeur: string): EtatQuiz {
  if (question === "epaules") {
    if (valeur === "plus_larges") return { resultat: "f_triangle_inverse" };
    if (valeur === "plus_etroites") return { resultat: "f_poire" };
    return { question: "taille" };
  }
  if (question === "taille") return valeur === "marquee" ? { resultat: "f_sablier" } : { question: "ensemble" };
  return { resultat: valeur === "fine" ? "f_rectangle" : "f_pomme" };
}

/** Le numéro de la question (1 à 3), pour « Question 2 sur 3 » : le quiz en compte au plus trois. */
export const numeroQuestion = (q: QuestionQuiz): number => (q === "epaules" ? 1 : q === "taille" ? 2 : 3);
