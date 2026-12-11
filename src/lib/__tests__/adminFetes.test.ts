import { describe, expect, it } from "vitest";
import { aFondProposeParLeCatalogue, couverture, motifDuPull, piecesDeFeteAdmin } from "../adminFetes";
import type { CatalogItem } from "../catalog";
import type { CategoryKey } from "../types";
import { VESTIAIRE_ID_OFFSET } from "../vestiaire";

// Le module « Édition fêtes » de l'administration (11/12/2026, adminFetes.ts) : les mêmes règles que l'écran.

const piece = (id: number, cat: CategoryKey, name: string, over: Partial<CatalogItem> = {}): CatalogItem =>
  ({ id: VESTIAIRE_ID_OFFSET + id, name, cat, color: "Noir", hex: "#2A2724", season: "Hiver", worn: null, matiere: "Coton", genre: "femme", styleTags: ["Casual chic"], ...over }) as CatalogItem;

describe("le motif d'un pull", () => {
  it("à fond, discret, ou rien ; seulement pour un pull", () => {
    expect(motifDuPull(piece(1, "pull", "Pull de Noël à rennes"))).toBe("a_fond");
    expect(motifDuPull(piece(2, "pull", "Pull jacquard nordique"))).toBe("discret");
    expect(motifDuPull(piece(3, "pull", "Pull col rond en laine"))).toBe(null);
    expect(motifDuPull(piece(4, "jupe", "Jupe en tartan"))).toBe(null);
  });
});

describe("les pièces de fête, la couverture, « Oui, à fond ! »", () => {
  const lues = [
    { item: piece(1, "pull", "Pull de Noël à rennes"), gelee: true },
    { item: piece(2, "pull", "Pull jacquard nordique"), gelee: false },
    { item: piece(3, "jupe", "Jupe en velours"), gelee: false },
    { item: piece(4, "haut", "T-shirt blanc"), gelee: false },
    { item: piece(5, "pull", "Pull de Noël sapin", { genre: "homme" }), gelee: false },
  ];
  const pieces = piecesDeFeteAdmin(lues);
  it("garde les pièces de fête, avec l'id de la base", () => {
    expect(pieces.map((p) => p.id)).toEqual([1, 2, 3, 5]);
  });
  it("compte les visibles par ambiance et les gelées à part", () => {
    const l = couverture(pieces, "femme").find((x) => x.style === "casual_chic")!;
    expect(l.parAmbiance.elegance).toBe(1);
    expect(l.parAmbiance.noel).toBe(1);
    expect(l.pullsDiscrets).toBe(1);
    expect(l.pullsAFond).toBe(0);
    expect(l.gelees).toBe(1);
  });
  it("« Oui, à fond ! » : pas pour la femme (pull gelé), oui pour l'homme", () => {
    expect(aFondProposeParLeCatalogue(pieces, "femme")).toBe(false);
    expect(aFondProposeParLeCatalogue(pieces, "homme")).toBe(true);
  });
});
