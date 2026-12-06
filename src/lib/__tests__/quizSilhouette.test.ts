import { describe, expect, it } from "vitest";
import { MORPHOLOGIES } from "../profile";
import { QUESTIONS_QUIZ, repondre } from "../quizSilhouette";

describe("quiz silhouette", () => {
  it("épaules plus larges ou plus étroites : le résultat tout de suite", () => {
    expect(repondre("epaules", "plus_larges")).toEqual({ resultat: "f_triangle_inverse" });
    expect(repondre("epaules", "plus_etroites")).toEqual({ resultat: "f_poire" });
  });
  it("épaules et hanches pareilles : la taille, puis l'ensemble", () => {
    expect(repondre("epaules", "pareilles")).toEqual({ question: "taille" });
    expect(repondre("taille", "marquee")).toEqual({ resultat: "f_sablier" });
    expect(repondre("taille", "peu_marquee")).toEqual({ question: "ensemble" });
    expect(repondre("ensemble", "fine")).toEqual({ resultat: "f_rectangle" });
    expect(repondre("ensemble", "ronde")).toEqual({ resultat: "f_pomme" });
  });
  it("chaque réponse mène quelque part, et chaque silhouette est atteignable", () => {
    const atteintes = new Set<string>();
    for (const [q, def] of Object.entries(QUESTIONS_QUIZ))
      for (const r of def.reponses) {
        const e = repondre(q as keyof typeof QUESTIONS_QUIZ, r.valeur);
        if ("resultat" in e) atteintes.add(e.resultat);
      }
    expect([...atteintes].sort()).toEqual([...MORPHOLOGIES].sort());
  });
});
