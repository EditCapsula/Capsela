import { describe, expect, it } from "vitest";
import { resolveItemImage } from "../catalogImages";
import { item } from "./fixtures";

// 06/12/2026 : la photo détourée du partenaire tant que la pièce est en stock ; épuisée, le visuel généré revient.
describe("visuel du partenaire et stock", () => {
  const base = {
    id: 1, category: "sacs", name: "Cabas en cuir",
    url_image: "https://s/genere.webp", image_status: "ready",
    affiliate_image_url: "https://s/affilie/1-0a1b2c3d.webp", lien_affiliation: "https://www.awin1.com/cread.php",
  } as const;
  it("en stock (ou stock inconnu) : la photo du partenaire", () => {
    expect(resolveItemImage(item({ ...base, affiliation_disponible: true }))).toEqual({ kind: "affiliate", url: base.affiliate_image_url });
    expect(resolveItemImage(item({ ...base, affiliation_disponible: null })).url).toBe(base.affiliate_image_url);
  });
  it("épuisée : le visuel généré revient, et « Acheter » disparaît", () => {
    const it = item({ ...base, affiliation_disponible: false });
    expect(resolveItemImage(it)).toEqual({ kind: "generated", url: base.url_image });
    expect(it.affLink).toBeUndefined();
  });
  it("la marque du partenaire, tant que la pièce est en stock", () => {
    const lien = "https://www.awin1.com/cread.php?awinmid=116483&awinaffid=1&ued=https%3A%2F%2Fmacalyster.com%2Fproducts%2Fx";
    expect(item({ ...base, lien_affiliation: lien, affiliation_disponible: true }).brand).toBe("Mac Alyster");
    expect(item({ ...base, lien_affiliation: lien, affiliation_disponible: false }).brand).toBeUndefined();
    expect(item({ ...base, lien_affiliation: "https://www.awin1.com/cread.php?awinmid=999&ued=x", affiliation_disponible: true }).brand).toBeUndefined();
    // 09/12/2026 : Street One, en lien profond et en lien produit du flux.
    expect(item({ ...base, lien_affiliation: "https://www.awin1.com/cread.php?awinmid=13254&awinaffid=1&ued=https%3A%2F%2Fwww.street-one.fr%2Fp%2Fx", affiliation_disponible: true }).brand).toBe("Street One");
    expect(item({ ...base, lien_affiliation: "https://www.awin1.com/pclick.php?p=5012&a=1&m=13254", affiliation_disponible: true }).brand).toBe("Street One");
  });
});
