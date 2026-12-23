import { describe, expect, it } from "vitest";
import { alternativesClassees, lienAffiliationValide, poolDeRemplacement, remplacerDansIds, type ContexteLook } from "../remplacementPiece";
import type { Item } from "../types";
import { at, item } from "./fixtures";

/** Le remplacement d'une pièce d'un look (12/11/2026, remplacementPiece.ts). */
const T = "Printemps, Été, Automne, Hiver";
const dressing = (id: number, cat: Item["cat"], name: string, color = "Noir", hex = "#1D1A16"): Item => ({ id, cat, name, color, hex, worn: null }) as Item;

describe("provenance", () => {
  const perso = dressing(1, "haut", "T-shirt");
  const suggestion = item({ id: 50, category: "hauts", name: "Chemise", saison_capsule: T });
  it("une pièce du dressing se remplace dans le dressing ; une suggestion, dans le dressing et la capsule", () => {
    expect(poolDeRemplacement(perso, [perso, dressing(2, "haut", "Pull")], [suggestion]).map((p) => p.id)).toEqual([1, 2]);
    expect(poolDeRemplacement(suggestion, [perso], [suggestion, suggestion]).map((p) => p.id)).toEqual([1, suggestion.id]);
  });
});

describe("remplacerDansIds", () => {
  it("remplace la pièce à sa place, sans toucher aux autres ; jamais un doublon", () => {
    expect(remplacerDansIds([1, 2, 3], 2, 9)).toEqual([1, 9, 3]);
    expect(remplacerDansIds([1, 2, 3], 2, 3)).toEqual([1, 2, 3]);
    expect(remplacerDansIds([1, 2, 3], 7, 9)).toEqual([1, 2, 3]);
  });
});

describe("lien d'affiliation", () => {
  it("seulement une adresse http(s) valide", () => {
    expect(lienAffiliationValide("https://boutique.example/p/1")).toBe("https://boutique.example/p/1");
    expect(lienAffiliationValide("javascript:alert(1)")).toBeNull();
    expect(lienAffiliationValide("pas un lien")).toBeNull();
    expect(lienAffiliationValide(undefined)).toBeNull();
  });
});

describe("alternativesClassees", () => {
  const w = at(18, "Printemps / Été");
  const c: ContexteLook = { occasion: "quotidien", workMode: "Présentiel", dateContext: "Verre", weather: w, palette: [], morphology: null, colorimetrie: null, gender: "femme" };
  const haut = item({ id: 1, category: "hauts", name: "T-shirt blanc", couleur_dominante: "Blanc", saison_capsule: T, manches: "courtes" });
  const pantalon = item({ id: 2, category: "pantalons", name: "Pantalon noir", saison_capsule: T });
  const chaussures = item({ id: 3, category: "chaussures", name: "Baskets blanches", sous_type: "Baskets", couleur_dominante: "Blanc", saison_capsule: T });
  const look = [haut, pantalon, chaussures];
  it("exclut la pièce touchée et celles du look ; la même catégorie d'abord", () => {
    const pool = [
      haut,
      pantalon,
      chaussures,
      item({ id: 4, category: "jupes", name: "Jupe noire", saison_capsule: T }),
      item({ id: 5, category: "pantalons", name: "Jean brut", couleur_dominante: "Denim", saison_capsule: T }),
    ];
    const alts = alternativesClassees(look, pantalon, pool, c);
    expect(alts.length).toBeGreaterThan(0);
    expect(alts.map((p) => p.id)).not.toContain(pantalon.id);
    expect(alts.map((p) => p.id)).not.toContain(haut.id);
    expect(alts[0]?.cat).toBe("pantalon");
  });
});

describe("la capsule reste proposée quand le dressing n'a rien qui convienne (22/12/2026)", () => {
  // Signalé : « pourquoi je ne peux pas remplacer la chemise alors qu'il y a d'autres hauts du même type dans ma capsule ? »
  const w = at(8, "Automne / Hiver");
  const c: ContexteLook = { occasion: "travail_formel", workMode: "Présentiel", dateContext: "Verre", weather: w, palette: [], morphology: null, colorimetrie: null, gender: "femme" };
  const chemise = (id: number, name: string, couleur: string) => item({ id, category: "hauts", name, sous_type: "Chemise", couleur_dominante: couleur, saison_capsule: T, niveau_formalite: "business casual" });
  const actuelle = chemise(1, "Chemise satinée prune", "Prune");
  const autres = [chemise(11, "Chemise blanche", "Blanc"), chemise(12, "Chemise ivoire", "Ivoire")];
  const look = [
    actuelle,
    item({ id: 2, category: "pulls_gilets", name: "Pull col V marine", sous_type: "Pull", couleur_dominante: "Marine", saison_capsule: T, niveau_formalite: "business casual" }),
    item({ id: 3, category: "pantalons", name: "Pantalon marron", couleur_dominante: "Marron", saison_capsule: T, niveau_formalite: "business casual" }),
    item({ id: 4, category: "chaussures", name: "Ballerines noires", sous_type: "Ballerines", couleur_dominante: "Noir", saison_capsule: T }),
  ];
  const ids = (dressingPerso: Item[]) => alternativesClassees(look, actuelle, poolDeRemplacement(actuelle, dressingPerso, [actuelle, ...autres]), c).map((p) => p.id);
  const capsule = autres.map((p) => p.id).sort();

  it("sans haut dans le dressing : les chemises de la capsule", () => {
    expect(ids([]).sort()).toEqual(capsule);
  });
  it("un haut du dressing qui ne convient pas ne les efface pas", () => {
    expect(ids([{ ...dressing(1, "haut", "Sweat de sport"), season: "Toutes saisons", subtype: "T-shirt", niveauFormalite: 0, occasion: ["sport"] } as Item]).sort()).toEqual(capsule);
  });
  it("un haut du dressing qui convient passe d'abord, la capsule ensuite", () => {
    const perso = { ...dressing(7, "haut", "Chemise blanche", "Blanc", "#FFFFFF"), season: "Toutes saisons", subtype: "Chemise", niveauFormalite: 3 } as Item;
    const r = ids([perso]);
    expect(r[0]).toBe(7);
    expect(r.slice(1).sort()).toEqual(capsule);
  });
  it("une pièce du dressing ne se remplace toujours que dans le dressing", () => {
    const perso = { ...dressing(7, "haut", "Chemise blanche", "Blanc", "#FFFFFF"), season: "Toutes saisons", subtype: "Chemise", niveauFormalite: 3 } as Item;
    const tenue = [perso, ...look.slice(1)];
    expect(alternativesClassees(tenue, perso, poolDeRemplacement(perso, [perso], autres), c)).toEqual([]);
  });
});

describe("Remplacer accepte ce que le tirage accepte (22/12/2026, signalé une seconde fois)", () => {
  // « Aucune autre pièce ne convient à ce look » à la place d'une chemise satinée, par 9° : les autres hauts étaient tous sous leur
  // température minimale, ou sous le plancher de formalité, alors que le moteur compose avec eux.
  const contexte = (temp: number, occasion: ContexteLook["occasion"]): ContexteLook => ({
    occasion, workMode: "Présentiel", dateContext: "Verre", weather: at(temp, "Automne / Hiver"), palette: [], morphology: null, colorimetrie: null, gender: "femme",
  });
  const chemise = (id: number, name: string, couleur: string, min: number | null, formalite = "business casual") =>
    item({ id, category: "hauts", name, sous_type: "Chemise", couleur_dominante: couleur, saison_capsule: T, niveau_formalite: formalite, meteo_min_temp: min, manches: "longues" });
  const pantalon = item({ id: 3, category: "pantalons", name: "Pantalon marron", couleur_dominante: "Marron", saison_capsule: T, niveau_formalite: "business casual" });
  const ballerines = item({ id: 4, category: "chaussures", name: "Ballerines noires", sous_type: "Ballerines", saison_capsule: T });
  const pour = (piece: Item, look: Item[], pool: Item[], c: ContexteLook) => alternativesClassees(look, piece, poolDeRemplacement(piece, [], pool), c).map((p) => p.id);

  it("une chemise légère remplace une chemise légère", () => {
    const actuelle = chemise(1, "Chemise satinée prune", "Prune", 12);
    const autre = chemise(11, "Chemise blanche", "Blanc", 20);
    expect(pour(actuelle, [actuelle, pantalon, ballerines], [autre], contexte(9, "quotidien"))).toEqual([autre.id]);
  });
  it("une chemise à la bonne température passe avant une chemise trop légère, proposée seulement faute de mieux", () => {
    const actuelle = chemise(1, "Chemise satinée prune", "Prune", 5);
    const chaude = chemise(11, "Chemise en flanelle", "Blanc", 5);
    const legere = chemise(12, "Chemise ivoire", "Ivoire", 20);
    const look = [actuelle, pantalon, ballerines];
    expect(pour(actuelle, look, [chaude, legere], contexte(9, "quotidien"))).toEqual([chaude.id]);
    expect(pour(actuelle, look, [legere], contexte(9, "quotidien"))).toEqual([legere.id]);
  });
  it("faute de haut au plancher de l'occasion, le palier de repli du moteur ; jamais pour une pièce de sport", () => {
    const actuelle = chemise(1, "Chemise satinée prune", "Prune", 5);
    const casual = chemise(11, "Chemise en coton", "Blanc", 5, "casual chic");
    const sport = item({ id: 12, category: "hauts", name: "T-shirt technique", sous_type: "T-shirt", saison_capsule: T, niveau_formalite: "sport", occasions: "sport" });
    expect(pour(actuelle, [actuelle, pantalon, ballerines], [casual, sport], contexte(9, "travail_formel"))).toEqual([casual.id]);
  });
  it("par temps froid, une maille remplace le seul haut de la capsule ; jamais un gilet, ni par temps doux, ni sur une autre maille", () => {
    const actuelle = chemise(1, "Chemise satinée colorée", "Prune", null, "habille");
    const maille = (id: number, name: string, role: string) =>
      item({ id, category: "pulls_gilets", name, sous_type: "Pull", couleur_dominante: "Noir", saison_capsule: T, niveau_formalite: "business casual", role_piece: role });
    const pull = maille(14, "Pull jacquard", "base");
    const gilet = maille(15, "Gilet boutonné", "calque");
    const look = [actuelle, pantalon, ballerines];
    expect(pour(actuelle, look, [pull, gilet], contexte(9, "travail_formel"))).toEqual([pull.id]);
    expect(pour(pull, [pull, pantalon, ballerines], [actuelle], contexte(9, "travail_formel"))).toEqual([actuelle.id]);
    expect(pour(actuelle, look, [pull], contexte(18, "travail_formel"))).toEqual([]);
    expect(pour(actuelle, [...look, maille(16, "Pull col V", "base")], [pull], contexte(9, "travail_formel"))).toEqual([]);
  });
  it("une jupe sous sa température minimale ne remplace pas un pantalon sans collants", () => {
    const actuelle = chemise(1, "Chemise satinée prune", "Prune", 5);
    const jupe = item({ id: 13, category: "jupes", name: "Jupe satinée", couleur_dominante: "Noir", saison_capsule: T, meteo_min_temp: 16 });
    expect(pour(pantalon, [actuelle, pantalon, ballerines], [jupe], contexte(9, "quotidien"))).toEqual([]);
  });
});
