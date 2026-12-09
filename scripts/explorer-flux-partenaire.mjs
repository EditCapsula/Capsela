// EXPLORER LE FLUX DU PARTENAIRE (06/12/2026, demandé : « rattacher le lien à un autre produit du partenaire, plus proche de la pièce »).
// LECTURE SEULE : télécharge le flux Awin (secret AWIN_FLUX_MACALYSTER), garde les produits en stock dont le titre correspond à un filtre,
// et écrit sorties/flux-partenaire.json : titre, couleur, type, variante, page produit et photo. Ni la clé Awin ni l'adresse du flux
// n'y figurent. Rien n'est écrit dans le catalogue. Entrées : FLUX_URL, FILTRE (expression régulière sur le titre, insensible à la casse).
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { disponible, lireCsv, photoDuFlux } from "./stockAffiliation.mjs";

const { FLUX_URL } = process.env;
const filtre = new RegExp(process.env.FILTRE || "sac|pochette|cabas|panier|bandouli|crossbody|baguette", "i");
// 09/12/2026 (Street One, 40 000 produits) : GROUPES = des filtres séparés par « ; », un par type de pièce de la capsule. Chaque groupe
// garde au plus MAX produits en stock (une ligne par page produit : les tailles d'une même pièce ne comptent qu'une fois), et la liste
// est aussi écrite dans le journal de la tâche, une ligne par produit, pour être lue sans télécharger l'artefact.
const groupes = (process.env.GROUPES || "").split(";").map((g) => g.trim()).filter(Boolean);
const MAX = Number(process.env.MAX || 12);
if (!FLUX_URL) {
  console.log(`::error::Secret ${process.env.SECRET || "AWIN_FLUX_MACALYSTER"} absent.`);
  process.exit(1);
}
const rep = await fetch(FLUX_URL);
if (!rep.ok) {
  console.log(`::error::Flux indisponible (${rep.status}).`);
  process.exit(1);
}
const octets = Buffer.from(await rep.arrayBuffer());
let texte;
if (octets[0] === 0x50 && octets[1] === 0x4b) {
  const d = mkdtempSync(join(tmpdir(), "flux-"));
  writeFileSync(join(d, "f.zip"), octets);
  texte = execFileSync("unzip", ["-p", join(d, "f.zip")], { maxBuffer: 512 * 1024 * 1024 }).toString("utf8");
} else if (octets[0] === 0x1f && octets[1] === 0x8b) texte = gunzipSync(octets).toString("utf8");
else texte = octets.toString("utf8");
const lignes = lireCsv(texte);
console.log(`Colonnes du flux : ${lignes.length ? Object.keys(lignes[0]).join(", ") : "aucune"}`);

// La page produit, sans paramètre de suivi : seule l'adresse du marchand (et sa variante) sert à refaire le lien d'affiliation.
const page = (l) => {
  for (const c of ["link", "merchant_deep_link"]) {
    try {
      const u = new URL(l[c]);
      const v = u.searchParams.get("variant");
      return `${u.origin}${u.pathname}${v ? `?variant=${v}` : ""}`;
    } catch {
      /* colonne suivante */
    }
  }
  return null;
};
const titre = (l) => l.title ?? l.product_name ?? "";
const enStock = lignes.filter((l) => disponible(l) === true);
const choisies = groupes.length
  ? groupes.flatMap((g) => {
      const re = new RegExp(g, "i");
      const vues = new Set();
      return enStock
        .filter((l) => re.test(titre(l)) || re.test(l.merchant_category ?? ""))
        .filter((l) => {
          const k = page(l);
          if (!k || vues.has(k)) return false;
          vues.add(k);
          return true;
        })
        .slice(0, MAX)
        .map((l) => ({ ...l, __groupe: g }));
    })
  : enStock.filter((l) => filtre.test(titre(l)));
const produits = choisies
  .map((l) => ({
    groupe_capsule: l.__groupe ?? null,
    produit_awin: l.aw_product_id ?? null,
    marchand: l.merchant_id ?? l.advertiser_id ?? null,
    categorie: l.merchant_category ?? "",
    variante: l.id ?? null,
    groupe: l.item_group_id ?? null,
    titre: l.title ?? l.product_name ?? "",
    couleur: l.color ?? l.colour ?? "",
    type: l.product_type ?? l.google_product_category ?? "",
    prix: l.price ?? l.search_price ?? "",
    page: page(l),
    photo: photoDuFlux(l),
    // 09/12/2026 : toutes les photos du produit (portées et à plat), pour choisir la photo à plat quand le marchand en a une.
    photos: [...new Set(["merchant_image_url", "large_image", "aw_image_url", "alternate_image", "alternate_image_two", "alternate_image_three", "alternate_image_four", "image_link"].map((c) => (l[c] ?? "").trim()).filter((v) => /^https:\/\//.test(v)))],
  }))
  .filter((p) => p.page && p.photo);
mkdirSync("sorties", { recursive: true });
writeFileSync("sorties/flux-partenaire.json", JSON.stringify(produits, null, 1));
console.log(`${produits.length} produits en stock retenus par le filtre.`);
if (lignes.length) console.log(`Marchands du flux : ${[...new Set(lignes.map((l) => `${l.merchant_id ?? l.advertiser_id ?? "?"} ${l.merchant_name ?? ""}`.trim()))].join(" · ")}`);
for (const p of produits) console.log(`PRODUIT\t${JSON.stringify(p)}`);
