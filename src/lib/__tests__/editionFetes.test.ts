import { describe, expect, it } from "vitest";
import { representativeWeatherFor } from "../capsule";
import {
  ambiancePossible,
  estPullDeNoel,
  pullPermis,
  nomsDesLooks,
  sansPullDeNoelHorsNoel,
  pullDeNoelAFondDisponible,
  OCCASIONS_FETES,
  ambiancesDeLaPiece,
  composerTenuesDeFete,
  EDITION_FETES_ACTIVE,
  editionFetesOuverte,
  periodeEditionFetes,
  estPieceForte,
  estPullDeNoelAFond,
  jourDeLOccasion,
  noteDeFete,
  piecesDeFete,
  poolDeFete,
  BONUS_AMBIANCE,
  BONUS_EDITION,
  BONUS_PULL_A_FOND,
  PENALITE_PIECE_FORTE,
} from "../editionFetes";
import { lireChoix } from "../choixFetes";
import { isCompleteOutfit } from "../logic";
import type { CategoryKey, Item, ShoeType } from "../types";

// L'édition fêtes « Les fêtes, à ton image » (10/12/2026, editionFetes.ts) : quatre occasions, trois ambiances, le pull de Noël.

const p = (id: number, cat: CategoryKey, name: string, over: Partial<Item> = {}): Item =>
  ({ id, name, cat, color: "Noir", hex: "#2A2724", season: "Toutes saisons", worn: null, matiere: "Coton", ...over }) as Item;
const hiver = representativeWeatherFor("Hiver");
const occ = (cle: string) => OCCASIONS_FETES.find((o) => o.cle === cle)!;

describe("la période et les dates", () => {
  it("la période va du 1er décembre au 2 janvier", () => {
    expect(periodeEditionFetes(new Date(2026, 11, 1))).toBe(true);
    expect(periodeEditionFetes(new Date(2027, 0, 2))).toBe(true);
    expect(periodeEditionFetes(new Date(2027, 0, 3))).toBe(false);
    expect(periodeEditionFetes(new Date(2026, 10, 30))).toBe(false);
  });
  it("ouverte seulement si l'interrupteur est allumé", () => {
    expect(editionFetesOuverte(new Date(2026, 11, 20))).toBe(EDITION_FETES_ACTIVE);
    expect(editionFetesOuverte(new Date(2026, 10, 30))).toBe(false);
  });
  it("le jour de l'évènement : le 24, le 25 et le 31 décembre tant qu'ils ne sont pas passés, aucun pour la soirée de fêtes", () => {
    expect(jourDeLOccasion(occ("repas_noel"), new Date(2026, 11, 10))).toBe("2026-12-24");
    expect(jourDeLOccasion(occ("nouvel_an"), new Date(2026, 11, 31))).toBe("2026-12-31");
    expect(jourDeLOccasion(occ("repas_noel"), new Date(2026, 11, 26))).toBeNull();
    expect(jourDeLOccasion(occ("nouvel_an"), new Date(2027, 0, 1))).toBeNull();
    expect(jourDeLOccasion(occ("brunch"), new Date(2026, 11, 10))).toBe("2026-12-25");
    expect(jourDeLOccasion(occ("soiree_fetes"), new Date(2026, 11, 10))).toBeNull();
  });
});

describe("lire une pièce", () => {
  it("les ambiances au nom et à la matière, jamais le velours côtelé", () => {
    expect(ambiancesDeLaPiece(p(1, "pantalon", "Pantalon droit en velours bordeaux"))).toEqual(["elegance"]);
    expect(ambiancesDeLaPiece(p(1, "jupe", "Jupe midi plissée métallisée"))).toEqual(["festive"]);
    expect(ambiancesDeLaPiece(p(1, "pull", "Pull jacquard à flocons marine"))).toEqual(["noel"]);
    expect(ambiancesDeLaPiece(p(1, "pull", "Pull de Noël oversize à rennes"))).toEqual(["noel"]);
    expect(ambiancesDeLaPiece({ ...p(1, "pantalon", "Pantalon droit"), matiereBrute: "Velours côtelé" } as Item)).toEqual([]);
  });
  it("une pièce forte : ce qui brille, le vrai pull de Noël, une pièce statement ; pas le velours ni le jacquard", () => {
    expect(estPieceForte(p(1, "haut", "Top à sequins champagne"))).toBe(true);
    expect(estPieceForte(p(1, "pull", "Pull de Noël brodé de sapins"))).toBe(true);
    expect(estPieceForte(p(1, "veste", "Blazer", { statement: true }))).toBe(true);
    expect(estPieceForte(p(1, "pantalon", "Pantalon en velours"))).toBe(false);
    expect(estPieceForte(p(1, "pull", "Pull jacquard à flocons"))).toBe(false);
    expect(estPullDeNoelAFond(p(1, "pull", "Pull jacquard à flocons"))).toBe(false);
  });
});

describe("la note de fête", () => {
  const velours = p(1, "pantalon", "Pantalon en velours");
  const satin = p(2, "haut", "Top en satin");
  const sequins = p(3, "haut", "Top à sequins");
  const lame = p(4, "jupe", "Jupe en lamé");
  const rennes = p(5, "pull", "Pull de Noël à rennes");
  it("l'ambiance choisie : deux pièces au plus comptées", () => {
    expect(noteDeFete([velours, satin, p(6, "veste", "Blazer en velours")], "elegance", null)).toBe(2 * BONUS_AMBIANCE);
    // Sans ambiance ni pull : le bonus d'édition (11/12/2026), une fois, dès qu'une pièce de fête est portée.
    expect(noteDeFete([velours], null, null)).toBe(BONUS_EDITION);
    expect(noteDeFete([velours, satin], null, null)).toBe(BONUS_EDITION);
    expect(noteDeFete([velours], null, null, { bonusEdition: 0 })).toBe(0);
  });
  it("une seule pièce forte : chaque pièce forte en plus coûte", () => {
    expect(noteDeFete([sequins, velours], null, null, { bonusEdition: 0 })).toBe(0);
    expect(noteDeFete([sequins, lame], null, null, { bonusEdition: 0 })).toBe(-PENALITE_PIECE_FORTE);
  });
  it("« Oui, à fond ! » récompense le vrai pull de Noël", () => {
    expect(noteDeFete([rennes, velours], null, "a_fond")).toBe(BONUS_PULL_A_FOND);
    expect(noteDeFete([rennes, velours], null, "sans")).toBe(0);
  });
});

describe("le pool", () => {
  const catalogue = [
    p(100001, "jupe", "Jupe à sequins", { genre: "femme", styleTags: ["Glamour"] } as Partial<Item>),
    p(100002, "pull", "Pull de Noël à rennes", { genre: "femme", styleTags: ["Streetwear"] } as Partial<Item>),
    p(100003, "pull", "Pull jacquard à flocons", { genre: "femme", styleTags: ["Glamour"] } as Partial<Item>),
    p(100004, "haut", "T-shirt blanc", { genre: "femme", styleTags: ["Glamour"] } as Partial<Item>),
  ];
  it("les pièces de fête du style ; rien sans style", () => {
    expect(piecesDeFete(catalogue, "femme", ["glamour"], null).map((x) => x.id)).toEqual([100001, 100003]);
    expect(piecesDeFete(catalogue, "femme", [], "a_fond")).toEqual([]);
  });
  it("« à fond » sans pull de Noël du style : ceux du genre ; « sans » et « discret » : aucun", () => {
    expect(piecesDeFete(catalogue, "femme", ["glamour"], "a_fond").map((x) => x.id)).toContain(100002);
    expect(piecesDeFete(catalogue, "femme", ["streetwear"], "sans").map((x) => x.id)).not.toContain(100002);
    expect(piecesDeFete(catalogue, "femme", ["streetwear"], "discret").map((x) => x.id)).not.toContain(100002);
  });
  it("sans doublon et sans manteau", () => {
    const base = [p(1, "haut", "Chemise"), p(2, "manteau", "Manteau long")];
    expect(poolDeFete(base, [base[0], p(3, "jupe", "Jupe à sequins")]).map((x) => x.id)).toEqual([1, 3]);
  });
});

describe("les tenues", () => {
  const pool = [
    p(1, "haut", "Top en satin noir", { subtype: "Top", rolePiece: "base", niveauFormalite: 4 }),
    p(2, "haut", "Blouse en soie ivoire", { subtype: "Blouse", rolePiece: "base", niveauFormalite: 4, color: "Ivoire", hex: "#EFE6D6" }),
    p(3, "jupe", "Jupe à sequins dorée", { niveauFormalite: 4, color: "Champagne", hex: "#E8D9B5" }),
    p(4, "pantalon", "Pantalon fluide noir", { niveauFormalite: 4 }),
    p(5, "jupe", "Jupe midi en velours", { niveauFormalite: 4, color: "Bordeaux", hex: "#6B1F2A" }),
    p(6, "chaussures", "Escarpins noirs", { shoeType: "Escarpins" as ShoeType, niveauFormalite: 4 }),
    p(7, "chaussures", "Sandales à talons", { shoeType: "Sandales à talons" as ShoeType, niveauFormalite: 4 }),
  ];
  const tenues = (cle = "nouvel_an", ambiance: "elegance" | "festive" | "noel" | null = null) =>
    composerTenuesDeFete({ pool, meteo: hiver, occasion: occ(cle), ambiance, pull: null, preferredHexes: [], gender: "femme", morphology: null });
  it("au plus trois tenues, complètes, différentes, classées", () => {
    const t = tenues();
    expect(t.length).toBeGreaterThan(0);
    expect(t.length).toBeLessThanOrEqual(3);
    for (const x of t) expect(isCompleteOutfit(x.ids.map((id) => pool.find((q) => q.id === id)!))).toBe(true);
    expect(new Set(t.map((x) => [...x.ids].sort().join(","))).size).toBe(t.length);
    for (let i = 1; i < t.length; i++) expect(t[i - 1].note).toBeGreaterThanOrEqual(t[i].note);
  });
  it("sans pièce possible, aucune tenue", () => {
    expect(composerTenuesDeFete({ pool: [p(1, "haut", "Top")], meteo: hiver, occasion: occ("repas_noel"), ambiance: null, pull: null, preferredHexes: [], gender: "femme", morphology: null })).toEqual([]);
  });
});

describe("les choix gardés", () => {
  it("relus avec leurs valeurs par défaut quand ils sont illisibles", () => {
    expect(lireChoix(null)).toEqual({ occasion: "repas_noel", ambiance: null, pull: null });
    expect(lireChoix({ occasion: "brunch", ambiance: "noel", pull: "a_fond" })).toEqual({ occasion: "brunch", ambiance: "noel", pull: "a_fond" });
    expect(lireChoix({ occasion: "x", ambiance: 3, pull: "oui" })).toEqual({ occasion: "repas_noel", ambiance: null, pull: null });
  });
});

describe("le pull de Noël et l'ambiance de Noël (11/12/2026)", () => {
  type P = Parameters<typeof pullPermis>[0];
  const pull = (name: string) => ({ name, subtype: "Pull col rond", color: "Marine", cat: "pull" }) as P;
  it("« Sans pull de Noël » écarte tout pull de Noël, même discret ; « discret » écarte ceux à fond", () => {
    const flocons = pull("Pull jacquard à flocons marine");
    const rennes = pull("Pull de Noël à rennes rouge");
    const uni = pull("Pull col roulé en cachemire noir");
    const jupe = { name: "Jupe plissée en tartan", subtype: "Jupe", color: "Rouge", cat: "jupe" } as P;
    expect(estPullDeNoel(flocons)).toBe(true);
    expect(estPullDeNoel(jupe)).toBe(false);
    expect([flocons, rennes, uni, jupe].filter((p) => pullPermis(p, "sans")).map((p) => p.name)).toEqual([uni.name, jupe.name]);
    expect([flocons, rennes, uni].filter((p) => pullPermis(p, "discret")).map((p) => p.name)).toEqual([flocons.name, uni.name]);
    expect([flocons, rennes, uni].every((p) => pullPermis(p, null) && pullPermis(p, "a_fond"))).toBe(true);
  });

  it("« Oui, à fond ! » n'est proposé que s'il existe un vrai pull de Noël, au dressing ou au catalogue de l'univers", () => {
    const rennes = p(1, "pull", "Pull de Noël à rennes rouge");
    const flocons = p(2, "pull", "Pull jacquard à flocons marine");
    const bijou = p(3, "bijou", "Boucles d'oreilles sapin");
    expect(pullDeNoelAFondDisponible([], [flocons, bijou], "femme")).toBe(false);
    expect(pullDeNoelAFondDisponible([], [rennes], "femme")).toBe(true);
    expect(pullDeNoelAFondDisponible([rennes], [], "homme")).toBe(true);
    expect(pullDeNoelAFondDisponible([], [{ ...rennes, genre: "homme" } as Item], "femme")).toBe(false);
  });

  it("au quotidien, pas de pull de Noël hors du 24 et du 25 décembre, quelle que soit l'occasion", () => {
    const flocons = p(1, "pull", "Pull jacquard à flocons");
    const uni = p(2, "pull", "Pull fin en cachemire");
    const pool = [flocons, uni];
    const le = (j: number, m = 11) => new Date(2026, m, j, 19);
    // Toutes les occasions du quotidien depuis le 16/12/2026 : seuls le 24 et le 25 décembre gardent le pull.
    expect(sansPullDeNoelHorsNoel(pool, le(11)).map((x) => x.id)).toEqual([2]);
    expect(sansPullDeNoelHorsNoel(pool, le(24)).map((x) => x.id)).toEqual([1, 2]);
    expect(sansPullDeNoelHorsNoel(pool, le(25)).map((x) => x.id)).toEqual([1, 2]);
    expect(sansPullDeNoelHorsNoel(pool, le(31)).map((x) => x.id)).toEqual([2]);
  });

  it("l'Esprit de Noël ne vaut que pour le repas de Noël et le brunch", () => {
    expect(ambiancePossible("noel", "repas_noel")).toBe(true);
    expect(ambiancePossible("noel", "brunch")).toBe(true);
    expect(ambiancePossible("noel", "nouvel_an")).toBe(false);
    expect(ambiancePossible("noel", "soiree_fetes")).toBe(false);
    expect(ambiancePossible("festive", "nouvel_an")).toBe(true);
  });
});

describe("le nom d'un look (11/12/2026) : son caractère, lu sur ses pièces", () => {
  const noir = (id: number, cat: CategoryKey, name: string, over: Partial<Item> = {}) => p(id, cat, name, { color: "Noir", ...over });
  it("le premier caractère qui s'applique nomme le look", () => {
    const [a, b, c] = nomsDesLooks(
      [
        [noir(1, "haut", "Top à sequins"), noir(2, "pantalon", "Pantalon en velours")],
        [noir(3, "veste", "Blazer en velours"), noir(4, "pantalon", "Pantalon tailleur")],
        [noir(5, "pull", "Pull fin"), noir(6, "jupe", "Jupe droite"), p(7, "bijou", "Créoles dorées", { color: "Doré" })],
      ],
      "elegance"
    );
    expect(a).toEqual({ nom: "À paillettes", numero: null });
    expect(b).toEqual({ nom: "En velours", numero: null });
    expect(c).toEqual({ nom: "Tout en noir", numero: null });
  });
  it("deux looks n'ont pas le même nom : le second prend son caractère suivant, puis l'ambiance, puis un numéro", () => {
    const velours = [noir(1, "veste", "Blazer en velours"), noir(2, "pantalon", "Pantalon")];
    const noms = nomsDesLooks([velours, velours, velours, velours, velours], "festive");
    expect(noms.map((n) => n.nom)).toEqual(["En velours", "Tout en noir", "En pantalon", "Festif", "En velours"]);
    expect(noms[4].numero).toBe(2);
  });
  it("jamais inventé : un velours côtelé n'est pas « En velours »", () => {
    const [n] = nomsDesLooks([[p(1, "pull", "Pull en velours côtelé", { color: "Taupe" })]], "elegance");
    expect(n.nom).toBe("Chic");
  });
});

describe("la réponse au pull de Noël se voit dans les looks (12/12/2026)", () => {
  it("« Oui, à fond ! » : le premier look porte le pull de Noël quand le moteur peut l'utiliser", () => {
    const pool = [
      p(1, "pull", "Pull de Noël à rennes", { color: "Rouge", hex: "#933B33" }),
      p(2, "pull", "Pull col rond uni", { color: "Noir" }),
      p(3, "pull", "Pull fin en cachemire", { color: "Noir" }),
      p(4, "pantalon", "Pantalon droit", { color: "Noir" }),
      p(5, "chaussures", "Bottines en cuir", { color: "Noir", shoeType: "Bottines" as ShoeType }),
    ];
    const looks = composerTenuesDeFete({ pool, meteo: hiver, occasion: occ("brunch"), ambiance: "noel", pull: "a_fond", preferredHexes: [], gender: "femme", morphology: null, colorimetrie: null, coupesPreferees: null });
    expect(looks.length).toBeGreaterThan(0);
    expect(looks[0].ids).toContain(1);
  });
});

