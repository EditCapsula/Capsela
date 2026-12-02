import { describe, expect, it } from "vitest";
import { autresManteaux, coucheEnPlus, separerCoucheExterieure, temperatureReelle } from "../coucheExterieure";
import { SEUIL_MANTEAU } from "../logic";
import type { CategoryKey, Item } from "../types";

const piece = (id: number, cat: CategoryKey, name: string): Item =>
  ({ id, name, cat, color: "Noir", hex: "#1D1A16", season: "Toutes saisons", worn: null }) as Item;

const robe = piece(1, "robe", "Robe noire");
const blazer = piece(2, "veste", "Blazer camel");
const ballerines = piece(3, "chaussures", "Ballerines");
const sac = piece(4, "sac", "Cabas cognac");
const manteau = piece(5, "manteau", "Manteau camel");
const trench = piece(6, "manteau", "Trench beige");
const haut = piece(7, "haut", "Chemise blanche");
const pantalon = piece(8, "pantalon", "Pantalon droit");

describe("la tenue et sa couche extérieure", () => {
  it("1. robe + blazer + chaussures + sac, manteau par le froid : le manteau à part, 4 pièces", () => {
    const { principal, exterieur } = separerCoucheExterieure([robe, blazer, ballerines, sac, manteau], 8);
    expect(exterieur).toBe(manteau);
    expect(principal.map((p) => p.id)).toEqual([1, 2, 3, 4]);
  });

  it("2. sans blazer, manteau par le froid : le manteau à part", () => {
    const { principal, exterieur } = separerCoucheExterieure([haut, pantalon, ballerines, manteau], 4);
    expect(exterieur).toBe(manteau);
    expect(principal).toHaveLength(3);
  });

  it("3. temps chaud : aucun bloc extérieur", () => {
    expect(separerCoucheExterieure([haut, pantalon, ballerines], 26).exterieur).toBeNull();
  });

  it("4. grand froid : le manteau proposé", () => {
    expect(separerCoucheExterieure([haut, pantalon, ballerines, manteau], -3).exterieur).toBe(manteau);
  });

  it("5. aucun manteau dans la tenue ni de candidat : aucun bloc", () => {
    const t = [haut, pantalon, ballerines];
    expect(separerCoucheExterieure(t, 5)).toEqual({ principal: t, exterieur: null, suggere: false, remplace: null, conseilManteauPlusLong: false, nature: "manteau" });
  });

  it("2 bis. tenue sans manteau, manteau disponible par le froid : il est proposé, hors du look", () => {
    const t = [robe, ballerines, sac];
    const r = separerCoucheExterieure(t, 10, [blazer, manteau, trench]);
    expect(r.exterieur).toBe(manteau);
    expect(r.suggere).toBe(true);
    expect(r.principal).toEqual(t);
    // 17/11/2026 : sous 22 °C, plus seulement par le froid. Le choix suit les candidats que le moteur admet (leurs bornes) : à 18°, le trench, rien sans candidat.
    expect(separerCoucheExterieure(t, 18, [trench]).exterieur).toBe(trench);
    expect(separerCoucheExterieure(t, 18, []).exterieur).toBeNull();
  });

  it("2 ter. aucun manteau adapté dans le dressing : un manteau de la capsule, dans la strate extérieure (12/11/2026)", () => {
    const t = [robe, ballerines, sac];
    const r = separerCoucheExterieure(t, 10, [], [trench]);
    expect(r.exterieur).toBe(trench);
    expect(r.suggere).toBe(true);
    // Le dressing passe d'abord.
    expect(separerCoucheExterieure(t, 10, [manteau], [trench]).exterieur).toBe(manteau);
  });

  it("8. une veste légère reste dans le look, même par le froid", () => {
    const { principal, exterieur } = separerCoucheExterieure([haut, pantalon, ballerines, blazer], 9);
    expect(exterieur).toBeNull();
    expect(principal).toContain(blazer);
  });

  it("9. tout manteau à part sous 22 °C (17/11/2026, arbitré : avant, un trench au-dessus de 12° restait dans le look)", () => {
    for (const t of [SEUIL_MANTEAU, 16, 20]) {
      const { principal, exterieur } = separerCoucheExterieure([robe, ballerines, trench], t);
      expect(exterieur).toBe(trench);
      expect(principal).not.toContain(trench);
    }
  });

  it("9 ter. à partir de 22 °C, aucune strate extérieure, ni manteau séparé ni manteau proposé (17/11/2026)", () => {
    expect(separerCoucheExterieure([robe, ballerines, trench], 21).exterieur).toBe(trench);
    const r = separerCoucheExterieure([robe, ballerines, trench], 22, [manteau], [manteau]);
    expect(r.exterieur).toBeNull();
    expect(r.conseilManteauPlusLong).toBe(false);
    expect(separerCoucheExterieure([robe, ballerines], 25, [trench]).exterieur).toBeNull();
  });

  it("9 bis. à la maison (Cocooning, Télétravail) : rien n'est séparé ni proposé", () => {
    const r = separerCoucheExterieure([robe, ballerines, trench], 8, [manteau], [manteau], true);
    expect(r.exterieur).toBeNull();
    expect(r.principal).toContain(trench);
    expect(separerCoucheExterieure([robe, ballerines], 8, [manteau], [], true).exterieur).toBeNull();
  });

  it("météo inconnue : rien n'est séparé, aucune recommandation « selon la météo »", () => {
    expect(separerCoucheExterieure([robe, manteau], null).exterieur).toBeNull();
    expect(separerCoucheExterieure([robe, manteau], undefined).exterieur).toBeNull();
    expect(separerCoucheExterieure([robe, manteau], Number.NaN).exterieur).toBeNull();
  });

  it("10. le nombre de pièces affiché est celui du look, manteau exclu", () => {
    expect(separerCoucheExterieure([robe, blazer, ballerines, sac, manteau], 10).principal).toHaveLength(4);
  });
});

describe("autres manteaux proposables", () => {
  it("6. seulement des manteaux, sans doublon avec la tenue ni avec celui proposé", () => {
    const candidats = [manteau, trench, trench, blazer, piece(9, "manteau", "Caban marine")];
    expect(autresManteaux(candidats, [robe, ballerines], manteau).map((p) => p.id)).toEqual([6, 9]);
  });
});


describe("la température qui peut parler de météo", () => {
  it("aujourd'hui : jamais les valeurs par défaut ; un autre jour : sa prévision seulement", () => {
    expect(temperatureReelle({ decalage: 0, sourceMeteo: "ville", tempDuJour: 8, prevue: null })).toBe(8);
    expect(temperatureReelle({ decalage: 0, sourceMeteo: "defaut", tempDuJour: 8, prevue: null })).toBeNull();
    expect(temperatureReelle({ decalage: 2, sourceMeteo: "ville", tempDuJour: 8, prevue: 4 })).toBe(4);
    expect(temperatureReelle({ decalage: 2, sourceMeteo: "ville", tempDuJour: 8, prevue: null })).toBeNull();
  });

  it("la minimale du jour décide quand la prévision la donne (16/11/2026) : stable, quelle que soit l'heure", () => {
    // 11° à 13° dans la journée, 13° à l'instant : la minimale, 11°, passe sous le seuil — la strate s'affiche toute la journée.
    expect(temperatureReelle({ decalage: 0, sourceMeteo: "position", tempDuJour: 13, prevue: null, minDuJour: 11 })).toBe(11);
    expect(temperatureReelle({ decalage: 0, sourceMeteo: "position", tempDuJour: 11, prevue: null, minDuJour: 11 })).toBe(11);
    expect(temperatureReelle({ decalage: 3, sourceMeteo: "ville", tempDuJour: 8, prevue: 14, minDuJour: 9 })).toBe(9);
    // Sans prévision, la règle d'avant ; sans vraie météo aujourd'hui, rien.
    expect(temperatureReelle({ decalage: 0, sourceMeteo: "ville", tempDuJour: 13, prevue: null, minDuJour: null })).toBe(13);
    expect(temperatureReelle({ decalage: 0, sourceMeteo: "defaut", tempDuJour: 13, prevue: null, minDuJour: 5 })).toBeNull();
  });
});

describe("la minimale dite à l'écran (24/11/2026)", () => {
  it("vraie quand la température rendue est la minimale du jour", async () => {
    const { temperatureEstMinimale, temperatureReelle } = await import("../coucheExterieure");
    const ex = { decalage: 0, sourceMeteo: "position", tempDuJour: 4, prevue: null, minDuJour: 2 };
    expect(temperatureReelle(ex)).toBe(2);
    expect(temperatureEstMinimale(ex)).toBe(true);
    expect(temperatureEstMinimale({ ...ex, minDuJour: null })).toBe(false);
    expect(temperatureEstMinimale({ ...ex, sourceMeteo: "defaut" })).toBe(false);
    expect(temperatureEstMinimale({ ...ex, decalage: 2 })).toBe(true);
  });
});

// UNE COUCHE EN PLUS, À LA MAISON (02/12/2026, arbitré : titre « Une couche en plus », le gilet de la tenue passe dans la strate, Télétravail
// et Cocooning ; surchemise, sweat zippé, gilet — jamais un blazer ni une veste en jean).
describe("à la maison, une couche en plus", () => {
  const gilet = { ...piece(20, "pull", "Gilet beige"), subtype: "Gilet" } as Item;
  const sweatZippe = { ...piece(21, "pull", "Sweat zippé gris"), subtype: "Sweat" } as Item;
  const pullFerme = { ...piece(22, "pull", "Pull col rond"), subtype: "Pull" } as Item;
  const surchemise = { ...piece(23, "veste", "Surchemise à carreaux"), subtype: "Surchemise" } as Item;
  const vesteJean = { ...piece(24, "veste", "Veste en jean"), subtype: "Veste en jean" } as Item;

  it("une couche : maille ouverte ou surchemise ; ni pull fermé, ni blazer, ni veste en jean, ni manteau", () => {
    expect(coucheEnPlus(gilet)).toBe(true);
    expect(coucheEnPlus(sweatZippe)).toBe(true);
    expect(coucheEnPlus(surchemise)).toBe(true);
    expect(coucheEnPlus(pullFerme)).toBe(false);
    expect(coucheEnPlus(blazer)).toBe(false);
    expect(coucheEnPlus(vesteJean)).toBe(false);
    expect(coucheEnPlus(manteau)).toBe(false);
  });
  it("le gilet de la tenue passe dans la strate, sans être compté comme proposé", () => {
    const r = separerCoucheExterieure([robe, gilet, ballerines], 8, [], [], true);
    expect(r.nature).toBe("couche");
    expect(r.exterieur).toBe(gilet);
    expect(r.suggere).toBe(false);
    expect(r.principal.map((p) => p.id)).toEqual([1, 3]);
  });
  it("sans couche dans la tenue : la première couche proposable, jamais un manteau", () => {
    const r = separerCoucheExterieure([haut, pantalon], 8, [manteau], [manteau], true, [manteau, surchemise]);
    expect(r.exterieur).toBe(surchemise);
    expect(r.suggere).toBe(true);
    expect(separerCoucheExterieure([haut, pantalon], 8, [manteau], [], true, []).exterieur).toBeNull();
  });
  it("à 22° et plus, ou sans météo : pas de strate", () => {
    expect(separerCoucheExterieure([robe, gilet], 22, [], [], true, [surchemise]).exterieur).toBeNull();
    expect(separerCoucheExterieure([robe, gilet], null, [], [], true, [surchemise]).exterieur).toBeNull();
  });
  it("hors maison, rien ne change : le manteau, jamais la couche", () => {
    const r = separerCoucheExterieure([robe, gilet, manteau], 8, [], [], false, [surchemise]);
    expect(r.nature).toBe("manteau");
    expect(r.exterieur).toBe(manteau);
  });
});
