import { ASTUCES } from "./astuces";
import { CENTRE_AIDE, type ThemeAide } from "./centreAide";
import { GENERATIONS_GRATUITES_PAR_JOUR } from "./premium";

/*
 * LES TEXTES DE L'APP MODIFIABLES DEPUIS L'ADMINISTRATION (03/12/2026, demandé : « pour être indépendante », point 3). Les astuces de
 * l'écran de chargement et le centre d'aide sont lus dans la table `textes_app` (migration 0071), que l'onglet « Textes » de
 * l'Administration modifie. Module pur : la lecture et l'écriture sont dans textesAppDonnees.ts.
 *
 * Les textes écrits dans le code (astuces.ts, centreAide.ts) restent le REPLI : avant la migration, hors ligne au premier lancement, ou
 * quand la table ne rend aucune ligne visible d'un type, l'app les affiche comme avant. L'écran de chargement s'affiche avant toute
 * requête : il lit la dernière version gardée sur l'appareil.
 */

export type TypeTexte = "astuce" | "aide";

export interface LigneTexte {
  id: number;
  type: TypeTexte;
  rubrique: string | null;
  ordre: number;
  titre: string | null;
  texte: string;
  titre_en: string | null;
  texte_en: string | null;
  visible: boolean;
}

/** Les variables qu'un texte peut citer entre accolades : remplacées à l'affichage, pour que le texte suive la règle du code. */
const enLettres = (n: number) => ["zéro", "une", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix"][n] ?? String(n);
export const VARIABLES_TEXTES: Readonly<Record<string, { fr: string; en: string; explication: string }>> = {
  generations: {
    fr: enLettres(GENERATIONS_GRATUITES_PAR_JOUR),
    en: String(GENERATIONS_GRATUITES_PAR_JOUR),
    explication: "la limite gratuite d'« Autre tenue » par jour",
  },
};

/** Remplace les variables connues ({generations}) ; une accolade inconnue reste telle quelle. */
export function remplirTexte(texte: string, langue: "fr" | "en" = "fr"): string {
  return texte.replace(/\{(\w+)\}/g, (tout, nom: string) => VARIABLES_TEXTES[nom]?.[langue] ?? tout);
}

const parOrdre = (a: LigneTexte, b: LigneTexte) => a.ordre - b.ordre || a.id - b.id;

/** Une astuce prête à afficher : sa version anglaise quand elle existe, sinon le texte français (traduit par l'appelant s'il le peut). */
export interface AstuceAffichee {
  fr: string;
  en: string | null;
}

/** Les astuces visibles, dans l'ordre ; celles du code si la table n'en rend aucune. */
export function astucesDepuis(lignes: readonly LigneTexte[] | null): AstuceAffichee[] {
  const visibles = (lignes ?? []).filter((l) => l.type === "astuce" && l.visible && l.texte.trim()).sort(parOrdre);
  if (!visibles.length) return ASTUCES.map((fr) => ({ fr, en: null }));
  return visibles.map((l) => ({ fr: remplirTexte(l.texte, "fr"), en: l.texte_en?.trim() ? remplirTexte(l.texte_en, "en") : null }));
}

/**
 * Le centre d'aide : les questions visibles, groupées par rubrique dans l'ordre de leur première question ; celui du code si la table
 * n'en rend aucune. Les rubriques n'ont pas d'identifiant stable en base : la clé est le nom de la rubrique.
 */
export function centreAideDepuis(lignes: readonly LigneTexte[] | null): readonly ThemeAide[] {
  const visibles = (lignes ?? []).filter((l) => l.type === "aide" && l.visible && l.titre?.trim() && l.rubrique?.trim() && l.texte.trim()).sort(parOrdre);
  if (!visibles.length) return CENTRE_AIDE;
  const themes: ThemeAide[] = [];
  for (const l of visibles) {
    const rubrique = l.rubrique!.trim();
    let theme = themes.find((t) => t.titre === rubrique);
    if (!theme) {
      theme = { id: rubrique, titre: rubrique, questions: [] };
      themes.push(theme);
    }
    theme.questions.push({ question: l.titre!.trim(), reponse: remplirTexte(l.texte, "fr") });
  }
  return themes;
}

/** Une ligne lue en base, vérifiée : une ligne mal formée est écartée plutôt que d'abîmer l'écran. */
export function ligneValide(x: unknown): x is LigneTexte {
  if (!x || typeof x !== "object") return false;
  const l = x as Record<string, unknown>;
  return (
    typeof l.id === "number" &&
    (l.type === "astuce" || l.type === "aide") &&
    typeof l.texte === "string" &&
    typeof l.ordre === "number" &&
    typeof l.visible === "boolean"
  );
}

/** L'ordre d'une nouvelle ligne : après la dernière de son type (et de sa rubrique pour l'aide). */
export function ordreSuivant(lignes: readonly LigneTexte[], type: TypeTexte, rubrique?: string | null): number {
  const memes = lignes.filter((l) => l.type === type && (type === "astuce" || !rubrique || l.rubrique === rubrique));
  return (memes.length ? Math.max(...memes.map((l) => l.ordre)) : 0) + 10;
}

/** Ce qui manque pour enregistrer une ligne ; null quand elle est complète. */
export function erreurLigne(l: Pick<LigneTexte, "type" | "rubrique" | "titre" | "texte">): string | null {
  if (!l.texte.trim()) return l.type === "astuce" ? "Écris le texte de l'astuce." : "Écris la réponse.";
  if (l.type === "aide" && !l.rubrique?.trim()) return "Indique la rubrique.";
  if (l.type === "aide" && !l.titre?.trim()) return "Écris la question.";
  const inconnues = [...l.texte.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).filter((n) => !VARIABLES_TEXTES[n]);
  if (inconnues.length) return `Variable inconnue : {${inconnues[0]}}. Seule {generations} est remplacée.`;
  return null;
}
