import { describe, expect, it } from "vitest";
import { aDetourer, decider, disponible, empreintePhoto, indexerFlux, lireCsv, lireLienAffiliation, LIGNES_MINIMUM, pageNormalisee, photoDuFlux } from "../../../scripts/stockAffiliation.mjs";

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
  it("la photo du partenaire : image_link, sinon les colonnes Awin ; rendue avec la décision (06/12/2026)", () => {
    expect(photoDuFlux({ image_link: "https://cdn.shopify.com/a.jpg" })).toBe("https://cdn.shopify.com/a.jpg");
    expect(photoDuFlux({ merchant_image_url: "https://x/b.jpg", image_link: "" })).toBe("https://x/b.jpg");
    expect(photoDuFlux({ image_link: "pas une adresse" })).toBeNull();
    const lignes = flux(LIGNES_MINIMUM, [{ advertiser_id: "116483", id: "42", availability: "in_stock", link: "", image_link: "https://x/c.jpg" }]);
    expect(decider([{ id: 7, name: "Cabas", lien_affiliation: lien("42"), affiliation_disponible: true }], lignes)[0].photo).toBe("https://x/c.jpg");
  });

  // 09/12/2026 : Street One, deuxième partenaire, sans `?variant=` : la pièce est retrouvée par sa page produit ou son produit Awin.
  const lienPage = (page: string, mid = "13254") => `https://www.awin1.com/cread.php?awinmid=${mid}&awinaffid=3110444&ued=${encodeURIComponent(page)}`;
  const fluxStreetOne = (extra: Record<string, string>[] = []) => [
    ...Array.from({ length: LIGNES_MINIMUM }, (_, i) => ({ aw_product_id: String(5000 + i), merchant_deep_link: `https://www.street-one.fr/p/piece-${i}`, in_stock: "1" })),
    ...extra,
  ];

  it("pageNormalisee : sans www, sans / final, sans paramètres, en minuscules", () => {
    expect(pageNormalisee("https://www.Street-One.fr/p/Pull-A/?color=noir")).toBe("street-one.fr/p/pull-a");
    expect(pageNormalisee("pas une adresse")).toBeNull();
  });

  it("lireLienAffiliation : lien profond sans variante, et lien produit pclick.php", () => {
    expect(lireLienAffiliation(lienPage("https://www.street-one.fr/p/pull-a?color=noir"))).toMatchObject({ marchand: "13254", variante: null, page: "street-one.fr/p/pull-a" });
    expect(lireLienAffiliation("https://www.awin1.com/pclick.php?p=5012&a=3110444&m=13254")).toMatchObject({ marchand: "13254", produit: "5012", page: null });
  });

  it("decider par page produit ou produit Awin ; une taille en stock suffit", () => {
    const lignes = fluxStreetOne([
      { aw_product_id: "9001", merchant_deep_link: "https://www.street-one.fr/p/pull-a?size=36", in_stock: "0" },
      { aw_product_id: "9002", merchant_deep_link: "https://www.street-one.fr/p/pull-a?size=38", in_stock: "1" },
      { aw_product_id: "9003", merchant_deep_link: "https://www.street-one.fr/p/jupe-b", in_stock: "0", merchant_image_url: "https://x/jupe.jpg" },
    ]);
    const r = decider(
      [
        { id: 1, name: "Pull", lien_affiliation: lienPage("https://street-one.fr/p/pull-a/") },
        { id: 2, name: "Jupe", lien_affiliation: lienPage("https://www.street-one.fr/p/jupe-b") },
        { id: 3, name: "Retirée", lien_affiliation: lienPage("https://www.street-one.fr/p/ancienne") },
        { id: 4, name: "Produit", lien_affiliation: "https://www.awin1.com/pclick.php?p=5003&a=3110444&m=13254" },
      ],
      lignes,
      "13254"
    );
    expect(r.map((x: { id: number; apres: boolean; raison: string }) => [x.id, x.apres, x.raison])).toEqual([
      [1, true, "en stock"],
      [2, false, "en rupture"],
      [3, false, "absente du flux"],
      [4, true, "en stock"],
    ]);
    expect(r[1].photo).toBe("https://x/jupe.jpg");
  });

  it("decider avec le marchand du flux : les pièces de l'autre partenaire ne sont pas touchées", () => {
    const pieces = [
      { id: 1, name: "Cabas", lien_affiliation: lien("7") },
      { id: 2, name: "Pull", lien_affiliation: lienPage("https://www.street-one.fr/p/piece-1") },
    ];
    expect(decider(pieces, fluxStreetOne(), "13254").map((x: { id: number }) => x.id)).toEqual([2]);
    expect(decider(pieces, flux(LIGNES_MINIMUM, [{ advertiser_id: "116483", id: "7", availability: "in_stock" }]), "116483").map((x: { id: number }) => x.id)).toEqual([1]);
  });

  it("Street One : la photo à plat, jamais la photo portée ; sans photo à plat, aucune (09/12/2026)", () => {
    const portee = "https://media.street-one.com/pdp/A1_2_m.webp";
    const aPlat = "https://media.street-one.com/pdp/A1_5.webp";
    expect(photoDuFlux({ merchant_image_url: portee, alternate_image: "https://media.street-one.com/pdp/A1_3_m.webp", alternate_image_four: aPlat })).toBe(aPlat);
    expect(photoDuFlux({ merchant_image_url: portee })).toBeNull();
    // La copie Awin de la photo portée n'est pas retenue non plus.
    const copieAwin = "https://images2.productserve.com/?w=200&h=200&bg=white&url=ssl%3Amedia.street-one.com%2Fpdp%2FA1_2_m.webp&feedId=33953";
    expect(photoDuFlux({ merchant_image_url: portee, aw_image_url: copieAwin, alternate_image_four: aPlat })).toBe(aPlat);
    expect(photoDuFlux({ aw_image_url: copieAwin })).toBeNull();
    expect(photoDuFlux({ image_link: "https://cdn.shopify.com/a.jpg" })).toBe("https://cdn.shopify.com/a.jpg");
  });

  it("aDetourer : sans visuel, ou quand la photo du partenaire change", () => {
    const photo = "https://x/c.jpg";
    expect(aDetourer(photo, null)).toBe(true);
    expect(aDetourer(photo, `https://s/affilie/7-${empreintePhoto(photo)}.webp`)).toBe(false);
    expect(aDetourer("https://x/autre.jpg", `https://s/affilie/7-${empreintePhoto(photo)}.webp`)).toBe(true);
    expect(aDetourer(null, null)).toBe(false);
  });
});
