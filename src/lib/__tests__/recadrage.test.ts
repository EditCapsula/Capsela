import { describe, expect, it } from "vitest";
import { COTE_MIN, cadreEnPixels, cadreInitial, deplacer, tailleDeSortie } from "../recadrage";

describe("recadrer une pièce importée", () => {
  it("part de la boîte lue, bornée à la photo ; sans boîte, un cadre centré", () => {
    expect(cadreInitial({ x: 0.1, y: 0.2, l: 0.3, h: 0.4 })).toEqual({ x: 0.1, y: 0.2, l: 0.3, h: 0.4 });
    expect(cadreInitial({ x: 0.8, y: 0.5, l: 0.5, h: 0.2 }).l).toBeCloseTo(0.2);
    expect(cadreInitial(undefined)).toEqual({ x: 0.2, y: 0.2, l: 0.6, h: 0.6 });
    expect(cadreInitial({ x: 0.1, y: 0.1, l: 0, h: 0.2 })).toEqual({ x: 0.2, y: 0.2, l: 0.6, h: 0.6 });
  });

  it("tirer un coin garde le coin opposé fixe", () => {
    const c = deplacer({ x: 0.2, y: 0.2, l: 0.4, h: 0.4 }, "bd", 0.1, -0.1);
    expect(c.x).toBeCloseTo(0.2);
    expect(c.y).toBeCloseTo(0.2);
    expect(c.l).toBeCloseTo(0.5);
    expect(c.h).toBeCloseTo(0.3);
    const d = deplacer({ x: 0.2, y: 0.2, l: 0.4, h: 0.4 }, "hg", 0.1, 0.1);
    expect(d.x + d.l).toBeCloseTo(0.6);
    expect(d.y + d.h).toBeCloseTo(0.6);
  });

  it("le cadre ne sort jamais de la photo et ne devient jamais trop petit", () => {
    const c = deplacer({ x: 0.2, y: 0.2, l: 0.4, h: 0.4 }, "hg", 0.9, -0.9);
    expect(c.l).toBeCloseTo(COTE_MIN);
    expect(c.y).toBe(0);
    const d = deplacer({ x: 0.2, y: 0.2, l: 0.4, h: 0.4 }, "centre", 2, -2);
    expect(d).toEqual({ x: 0.6, y: 0, l: 0.4, h: 0.4 });
  });

  it("le cadre en pixels reste dans l'image, jamais vide", () => {
    expect(cadreEnPixels({ x: 0.25, y: 0.5, l: 0.5, h: 0.5 }, 400, 200)).toEqual({ x: 100, y: 100, l: 200, h: 100 });
    expect(cadreEnPixels({ x: 1, y: 1, l: 0, h: 0 }, 10, 10)).toEqual({ x: 9, y: 9, l: 1, h: 1 });
  });

  it("plafonne la sortie en gardant les proportions", () => {
    expect(tailleDeSortie(4000, 3000)).toEqual({ l: 2000, h: 1500 });
    expect(tailleDeSortie(300, 500)).toEqual({ l: 300, h: 500 });
  });
});
