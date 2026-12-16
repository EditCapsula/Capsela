import { describe, expect, it } from "vitest";
import { estBotteHaute, portePantalon } from "../forme";
import { piecesComposees, piecesParEmplacement, silhouetteComplete, type EntreeCapsule } from "../capsuleOnglets";
import type { Item } from "../types";

// R-S42 (16/12/2026) : des bottes hautes avec une jupe, une robe ou un short ; jamais avec un pantalon.

const p = (id: number, cat: Item["cat"], name: string, over: Partial<Item> = {}): Item =>
  ({ id, name, cat, color: "Noir", hex: "#2A2724", season: "Automne / Hiver", worn: null, ...over }) as Item;
const sugg = (it: Item): EntreeCapsule => ({ item: it, possedee: false });

describe("R-S42 — les bottes hautes", () => {
  it("reconnaît des bottes hautes, pas des cuissardes ni des bottines", () => {
    expect(estBotteHaute(p(1, "chaussures", "Bottes hautes classiques", { subtype: "Bottes hautes" }))).toBe(true);
    expect(estBotteHaute(p(2, "chaussures", "Cuissardes en daim", { subtype: "Bottes hautes" }))).toBe(false);
    expect(estBotteHaute(p(3, "chaussures", "Bottines en cuir", { subtype: "Bottines" }))).toBe(false);
  });
  it("un pantalon, un jean ou une combinaison longue comptent comme pantalon ; une jupe, non", () => {
    expect(portePantalon([p(1, "pantalon", "Pantalon droit")])).toBe(true);
    expect(portePantalon([p(2, "jean", "Jean droit")])).toBe(true);
    expect(portePantalon([p(3, "combinaison", "Combinaison pantalon")])).toBe(true);
    expect(portePantalon([p(4, "jupe", "Jupe midi")])).toBe(false);
  });
  it("Composer : des bottes hautes avec un pantalon laissent place à une autre paire", () => {
    const g = piecesParEmplacement([
      sugg(p(1, "haut", "Pull fin")),
      sugg(p(2, "pantalon", "Pantalon droit")),
      sugg(p(3, "chaussures", "Bottes hautes classiques", { subtype: "Bottes hautes" })),
      sugg(p(4, "chaussures", "Bottines en cuir", { subtype: "Bottines" })),
    ]);
    const ids = piecesComposees(g, silhouetteComplete(g, { haut: 0, bas: 0, chaussures: 0 })).map((e) => e.item.id);
    expect(ids).toContain(4);
    expect(ids).not.toContain(3);
  });
});
