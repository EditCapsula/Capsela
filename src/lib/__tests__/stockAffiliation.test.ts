import { describe, expect, it } from "vitest";
import { decider, disponible, indexerFlux, lireCsv, lireLienAffiliation, LIGNES_MINIMUM } from "../../../scripts/stockAffiliation.mjs";

// 03/12/2026 : le stock des pièces affiliées, relu chaque jour dans le flux Awin (scripts/verifier-stock-affiliation.mjs).

const lien = (variante: string, mid = "116483") =>
  `https://www.awin1.com/cread.php?awinmid=${mid}&awinaffid=3110444&ued=${encodeURIComponent(`https://macalyster.com/products/sac-cabas-ines?variant=${variante}`)}`;

const flux = (n: number, extra: Record<string, string>[] = []) => [
  ...Array.from({ length: n }, (_, i) => ({ advertiser_id: "116483", id: String(1000 + i), availability: "in_stock", link: "" })),
  ...extra,
];

describe("stock des pièces affiliées", () => {
  it("lireCsv : guillemets, virgules et retours à la ligne dans un champ, BOM", () => {
    const l = lireCsv('﻿id,title,availability\r\n1,"Sac, ""Inès""\nnoir",in_stock\n2,Cabas,out_of_stock\n');
    expect(l).toEqual([
      { id: "1", title: 'Sac, "Inès"\nnoir', availability: "in_stock" },
      { id: "2", title: "Cabas", availability: "out_of_stock" },
    ]);
  });

  it("lireLienAffiliation : le marchand et la variante", () => {
    expect(lireLienAffiliation(lien("56440446157132"))).toMatchObject({ marchand: "116483", variante: "56440446157132" });
    expect(lireLienAffiliation("https://macalyster.com/products/x")).toBeNull();
    expect(lireLienAffiliation("pas un lien")).toBeNull();
  });

  it("disponible : availability, sinon in_stock", () => {
    expect(disponible({ availability: "in_stock" })).toBe(true);
    expect(disponible({ availability: "out of stock" })).toBe(false);
    expect(disponible({ availability: "preorder" })).toBe(true);
    expect(disponible({ in_stock: "0" })).toBe(false);
    expect(disponible({})).toBeNull();
  });

  it("decider : en stock, en rupture, absente du flux ; un autre marchand n'est pas touché", () => {
    const lignes = flux(LIGNES_MINIMUM, [
      { advertiser_id: "116483", id: "7", availability: "in_stock" },
      { advertiser_id: "116483", id: "8", availability: "out_of_stock" },
    ]);
    const r = decider(
      [
        { id: 1, name: "A", lien_affiliation: lien("7"), affiliation_disponible: false },
        { id: 2, name: "B", lien_affiliation: lien("8"), affiliation_disponible: true },
        { id: 3, name: "C", lien_affiliation: lien("9") },
        { id: 4, name: "D", lien_affiliation: lien("7", "999") },
      ],
      lignes
    );
    expect(r.map((x: { id: number; apres: boolean; raison: string }) => [x.id, x.apres, x.raison])).toEqual([
      [1, true, "en stock"],
      [2, false, "en rupture"],
      [3, false, "absente du flux"],
    ]);
  });

  it("un flux incomplet n'écrit rien", () => {
    expect(() => decider([{ id: 1, name: "A", lien_affiliation: lien("7") }], flux(3))).toThrow(/incomplet/);
    expect(indexerFlux(flux(3)).parVariante.size).toBe(3);
  });
});
