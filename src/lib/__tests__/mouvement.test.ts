import { describe, expect, it } from "vitest";
import { changementAuLacher, opaciteSortante, ordreDePose, sensDuGeste } from "../mouvement";

describe("le geste sur la planche (23/12/2026)", () => {
  it("attend une direction avant de choisir entre glisser et défiler", () => {
    expect(sensDuGeste(4, 5)).toBeNull();
    expect(sensDuGeste(-20, 6)).toBe("glisse");
    expect(sensDuGeste(6, 20)).toBe("defile");
    expect(sensDuGeste(12, 12)).toBe("defile");
  });
  it("au lâcher : long ou vif change la pièce, court et lent la laisse", () => {
    expect(changementAuLacher(-80, 600, 350)).toBe(1);
    expect(changementAuLacher(80, 600, 350)).toBe(-1);
    expect(changementAuLacher(-40, 60, 350)).toBe(1);
    expect(changementAuLacher(-40, 400, 350)).toBe(0);
    expect(changementAuLacher(-15, 10, 350)).toBe(0);
    expect(changementAuLacher(0, 0, 0)).toBe(0);
  });
  it("une pièce qui s'éloigne ne disparaît jamais sous le doigt", () => {
    expect(opaciteSortante(0, 200)).toBe(1);
    expect(opaciteSortante(-900, 200)).toBe(0.5);
  });
  it("la tenue se pose de haut en bas, puis de gauche à droite, sans changer la liste reçue", () => {
    const pieces = [{ id: 1, haut: 90, gauche: 0 }, { id: 2, haut: 5, gauche: 40 }, { id: 3, haut: 5, gauche: 2 }];
    expect(ordreDePose(pieces).map((p) => p.id)).toEqual([3, 2, 1]);
    expect(pieces[0].id).toBe(1);
  });
});
