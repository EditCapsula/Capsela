import { describe, expect, it } from "vitest";
import { piecesComposees, piecesParEmplacement, silhouetteComplete, type EntreeCapsule } from "../capsuleOnglets";
import type { Item } from "../types";

// 01/12/2026, signalé sur Capsule › Composer : un haut, une maille, des chaussures, aucun bas.
const piece = (id: number, cat: Item["cat"]): Item => ({ id, name: "Pièce " + id, cat, color: "Beige", hex: "#D8C8B0", season: "Toutes saisons", worn: null }) as Item;
const sugg = (it: Item): EntreeCapsule => ({ item: it, possedee: false });

describe("silhouetteComplete", () => {
  const groupes = piecesParEmplacement([sugg(piece(1, "haut")), sugg(piece(2, "pantalon")), sugg(piece(3, "pull")), sugg(piece(4, "chaussures")), sugg(piece(5, "robe"))]);
  it("une sélection sans robe ni bas (robe disparue de la capsule) retrouve un bas", () => {
    const sel = silhouetteComplete(groupes, { haut: 0, bas: -1, robe: -1, maille: 0, chaussures: 0 });
    expect(piecesComposees(groupes, sel).map((e) => e.item.cat)).toContain("pantalon");
  });
  it("avec une robe posée, rien ne change : ni haut ni bas", () => {
    const sel = { haut: -1, bas: -1, robe: 0, chaussures: 0 };
    expect(silhouetteComplete(groupes, sel)).toBe(sel);
  });
  it("sans aucun bas dans la capsule, rien n'est inventé", () => {
    const sansBas = piecesParEmplacement([sugg(piece(1, "haut")), sugg(piece(4, "chaussures"))]);
    const sel = silhouetteComplete(sansBas, { haut: 0, chaussures: 0 });
    expect(piecesComposees(sansBas, sel).map((e) => e.item.cat)).toEqual(["haut", "chaussures"]);
  });
  it("des collants gardés sous un pantalon revenu sont retirés (16/12/2026) ; sous une jupe, ils restent", () => {
    const collants = { ...piece(6, "accessoire"), accessoireType: "Collants" } as Item;
    const g = piecesParEmplacement([sugg(piece(1, "haut")), sugg(piece(2, "pantalon")), sugg(piece(4, "chaussures")), sugg(collants)]);
    const sel = silhouetteComplete(g, { haut: 0, bas: -1, robe: -1, chaussures: 0, accessoire: 0 });
    expect(piecesComposees(g, sel).map((e) => e.item.id)).not.toContain(6);
    const gJupe = piecesParEmplacement([sugg(piece(1, "haut")), sugg(piece(7, "jupe")), sugg(piece(4, "chaussures")), sugg(collants)]);
    expect(piecesComposees(gJupe, silhouetteComplete(gJupe, { haut: 0, bas: 0, chaussures: 0, accessoire: 0 })).map((e) => e.item.id)).toContain(6);
  });
});
