import { describe, expect, it } from "vitest";
import type { CatalogItem } from "../catalog";
import { resolveItemImage } from "../catalogImages";
import { avecIllustrations, ecartCouleur, illustrationDe } from "../illustrations";
import type { Item } from "../types";

const base = { season: "Toutes saisons", worn: null } as const;
const piece = (o: Partial<Item> = {}): Item => ({ ...base, id: 5, name: "Mon pantalon", cat: "pantalon", subtype: "Pantalon large", color: "Beige", hex: "#C8B79A", ...o }) as Item;
const cata = (id: number, o: Partial<CatalogItem> = {}): CatalogItem =>
  ({ ...piece({ id, name: "Pantalon large" }), genre: "femme", imageUrl: `u${id}`, imageStatus: "ready", ...o }) as CatalogItem;

describe("illustration d'une pièce sans photo (22/12/2026)", () => {
  it("même type, couleur la plus proche ; le visuel posé à plat quand il existe", () => {
    expect(illustrationDe(piece(), [cata(1, { hex: "#D3C3A8" }), cata(2, { hex: "#C8B79B" })], "femme")).toBe("u2");
    expect(illustrationDe(piece(), [cata(1, { imageHeroUrl: "h1" })], "femme")).toBe("h1");
  });
  it("rien d'assez proche : aucune illustration", () => {
    for (const c of [
      cata(1, { hex: "#1D1A16" }),
      cata(1, { subtype: "Pantalon droit" }),
      cata(1, { cat: "jean" }),
      cata(1, { genre: "homme" }),
      cata(1, { motif: "carreaux" }),
      cata(1, { imageStatus: "invalid" }),
      cata(1, { affiliateImageUrl: "marque" }),
      cata(1, { name: "Pantalon de Noël" }),
    ])
      expect(illustrationDe(piece(), [c], "femme")).toBeNull();
    expect(illustrationDe(piece({ subtype: undefined }), [cata(1, { subtype: undefined })], "femme")).toBeNull();
    expect(illustrationDe(piece({ matiere: "Cuir" }), [cata(1, { matiere: "Coton" })], "femme")).toBeNull();
    expect(illustrationDe(piece({ longueur: "courte" }), [cata(1, { longueur: "longue" })], "femme")).toBeNull();
  });
  it("la coupe déclarée départage deux couleurs voisines", () => {
    const c = [cata(1), cata(2, { hex: "#C9B99C", coupe: "Ample" } as Partial<CatalogItem>)];
    expect(illustrationDe(piece({ coupe: "Ample" } as Partial<Item>), c, "femme")).toBe("u2");
  });
  it("une photo prime toujours, et l'illustration se retire quand la photo arrive", () => {
    const [illustree] = avecIllustrations([piece()], [cata(1)], "femme");
    expect(resolveItemImage(illustree)).toEqual({ kind: "illustration", url: "u1" });
    const [avecPhoto] = avecIllustrations([{ ...illustree, photoUrl: "https://x/a.jpg" }], [cata(1)], "femme");
    expect(avecPhoto.illustrationUrl).toBeUndefined();
    expect(resolveItemImage(avecPhoto).kind).toBe("photo");
  });
  it("sans changement, la même liste est rendue", () => {
    const items = avecIllustrations([piece()], [cata(1)], "femme");
    expect(avecIllustrations(items, [cata(1)], "femme")).toBe(items);
    const seule = [piece({ photoUrl: "p" })];
    expect(avecIllustrations(seule, [cata(1)], "femme")).toBe(seule);
  });
  it("écart de couleur", () => {
    expect(ecartCouleur("#C8B79A", "#C8B79A")).toBe(0);
    expect(ecartCouleur("#C8B79A", "#A8713E")).toBeGreaterThan(14);
    expect(ecartCouleur("bleu", "#000000")).toBe(Infinity);
  });
});
