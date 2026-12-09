// LE STOCK DES PIÈCES AFFILIÉES (03/12/2026, demandé : « si une pièce est out of stock, que se passe-t-il ? », puis « prépare-le »).
// Fonctions pures, testées (src/lib/__tests__/stockAffiliation.test.ts) ; le téléchargement et l'écriture sont dans
// verifier-stock-affiliation.mjs.
//
// Un lien d'affiliation Awin (cread.php) porte la page produit du marchand dans `ued`, et, chez MacAlyster (Shopify), la VARIANTE précise dans `?variant=` : c'est
// le numéro de la ligne du flux (colonne `id` du flux au format Google, MacAlyster FR), et il figure aussi dans `link`. La disponibilité
// est lue dans `availability` (« in_stock », « out_of_stock », « preorder »…) ou, au format Awin classique, dans `in_stock` (1 / 0).

/** Lit un CSV (guillemets, guillemets doublés, retours à la ligne dans un champ, BOM, CRLF). Rend une ligne par objet, clés = en-tête. */
export function lireCsv(texte) {
  const t = texte.replace(/^﻿/, "");
  const lignes = [];
  let champ = "";
  let ligne = [];
  let guillemets = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (guillemets) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          champ += '"';
          i++;
        } else guillemets = false;
      } else champ += c;
    } else if (c === '"') guillemets = true;
    else if (c === ",") {
      ligne.push(champ);
      champ = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      ligne.push(champ);
      champ = "";
      if (ligne.length > 1 || ligne[0] !== "") lignes.push(ligne);
      ligne = [];
    } else champ += c;
  }
  if (champ !== "" || ligne.length) {
    ligne.push(champ);
    lignes.push(ligne);
  }
  const [entete, ...reste] = lignes;
  if (!entete) return [];
  return reste.map((l) => Object.fromEntries(entete.map((nom, i) => [nom.trim(), (l[i] ?? "").trim()])));
}

/**
 * LA PAGE PRODUIT, NORMALISÉE (09/12/2026, deuxième partenaire : Street One). Sans `?variant=` (boutique qui n'est pas sur Shopify),
 * une pièce est retrouvée dans le flux par sa page produit : hôte sans « www. », chemin sans « / » final, en minuscules, sans
 * paramètres. null pour une adresse illisible.
 */
export function pageNormalisee(adresse) {
  try {
    const u = new URL(String(adresse).trim());
    if (!/^https?:$/.test(u.protocol)) return null;
    return `${u.hostname.replace(/^www\./, "")}${u.pathname.replace(/\/+$/, "")}`.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Le marchand, la variante, la page produit et le produit Awin d'un lien d'affiliation ; null pour un lien qui n'en est pas un.
 * Deux formes de lien Awin : `cread.php?awinmid=…&ued=<page du marchand>` (lien profond) et `pclick.php?p=<produit>&m=<marchand>`
 * (lien d'un produit du flux, colonne `aw_deep_link`).
 */
export function lireLienAffiliation(lien) {
  try {
    const u = new URL(String(lien).trim());
    if (!/(^|\.)awin1\.com$/.test(u.hostname)) return null;
    const marchand = u.searchParams.get("awinmid") || u.searchParams.get("m");
    const ued = u.searchParams.get("ued");
    const p = u.searchParams.get("p");
    const produit = p && /^\d+$/.test(p) ? p : null;
    if (!marchand || (!ued && !produit)) return null;
    if (!ued) return { marchand, variante: null, page: null, produit };
    const page = new URL(ued);
    const variante = page.searchParams.get("variant");
    return { marchand, variante: variante && /^\d+$/.test(variante) ? variante : null, page: pageNormalisee(ued), produit };
  } catch {
    return null;
  }
}

/** Une ligne du flux est-elle disponible à l'achat ? true / false ; null quand le flux ne le dit pas. */
export function disponible(ligne) {
  const a = (ligne.availability ?? "").toLowerCase().replace(/[\s-]+/g, "_");
  if (a) return !["out_of_stock", "discontinued", "sold_out"].includes(a);
  const s = (ligne.in_stock ?? "").toLowerCase();
  if (s) return s === "1" || s === "true" || s === "yes";
  return null;
}

/**
 * LA PHOTO DU PARTENAIRE (06/12/2026, demandé : « on affiche de façon détourée les visuels du partenaire, mais s'il n'y a plus de stock
 * pour une pièce on revient sur le visuel précédent »). Son adresse dans une ligne du flux : `image_link` au format Google, sinon
 * les colonnes du format Awin classique. null sans photo lisible.
 */
export const COLONNES_PHOTO = [
  "image_link",
  "merchant_image_url",
  "large_image",
  "aw_image_url",
  "alternate_image",
  "alternate_image_two",
  "alternate_image_three",
  "alternate_image_four",
];
/**
 * JAMAIS DE PHOTO PORTÉE POUR UN PARTENAIRE (09/12/2026, demandé : « je ne veux pas de visuel porté pour le partenariat »). Chez Street
 * One (media.street-one.com), les photos portées finissent par « _m.webp » ; la photo de la pièce seule, à plat, par « _<n>.webp »
 * sans « _m ». Pour ce marchand, seule la photo à plat est retenue ; sans elle, aucune : la pièce garde son visuel du catalogue.
 */
const PHOTO_PORTEE = [{ hote: /(^|\.)street-one\.com$/, aPlat: /_\d+\.webp$/i }];
export function photoDuFlux(ligne) {
  const photos = COLONNES_PHOTO.map((c) => (ligne[c] ?? "").trim()).filter((v) => /^https:\/\//.test(v));
  for (const v of photos) {
    let hote = "";
    let chemin = "";
    try {
      const u = new URL(v);
      hote = u.hostname;
      chemin = u.pathname;
      // Les copies servies par Awin (images*.productserve.com/?url=ssl:media.street-one.com/…) : la photo d'origine est jugée.
      const origine = /(^|\.)productserve\.com$/.test(hote) ? u.searchParams.get("url") : null;
      if (origine) {
        const o = new URL(origine.replace(/^ssl:/, "https://").replace(/^http:/, "https:"));
        hote = o.hostname;
        chemin = o.pathname;
      }
    } catch {
      continue;
    }
    const regle = PHOTO_PORTEE.find((r) => r.hote.test(hote));
    if (!regle) return v;
    if (regle.aPlat.test(chemin)) return v;
  }
  return null;
}

/**
 * La disponibilité et la photo par variante (colonne `id`, sinon `?variant=` de `link`), par page produit (`link`,
 * `merchant_deep_link`) et par produit Awin (`aw_product_id`), et les marchands du flux. Une clé vue plusieurs fois (tailles,
 * couleurs d'une même page) est disponible dès qu'une de ses lignes l'est.
 */
const PAGES_DU_FLUX = ["link", "merchant_deep_link"];
const noter = (carte, cle, d) => carte.set(cle, carte.get(cle) === true ? true : d);
export function indexerFlux(lignes) {
  const parVariante = new Map();
  const parPage = new Map();
  const parProduit = new Map();
  const photos = new Map();
  const marchands = new Set();
  let lisibles = 0;
  for (const l of lignes) {
    if (l.advertiser_id) marchands.add(l.advertiser_id);
    const d = disponible(l);
    if (d == null) continue;
    let variante = /^\d+$/.test(l.id ?? "") ? l.id : null;
    if (!variante) {
      try {
        variante = new URL(l.link || l.merchant_deep_link || "").searchParams.get("variant");
      } catch {
        variante = null;
      }
    }
    const photo = photoDuFlux(l);
    const cles = [];
    if (variante) {
      noter(parVariante, variante, d);
      cles.push(`v:${variante}`);
    }
    for (const c of PAGES_DU_FLUX) {
      const page = l[c] ? pageNormalisee(l[c]) : null;
      if (page) {
        noter(parPage, page, d);
        cles.push(`p:${page}`);
      }
    }
    if (/^\d+$/.test(l.aw_product_id ?? "")) {
      noter(parProduit, l.aw_product_id, d);
      cles.push(`a:${l.aw_product_id}`);
    }
    if (cles.length) lisibles++;
    if (photo) for (const k of cles) if (!photos.has(k)) photos.set(k, photo);
  }
  return { parVariante, parPage, parProduit, photos, marchands, lisibles };
}

/** En dessous de ce nombre de lignes lisibles, le flux est tenu pour incomplet : rien n'est écrit (un téléchargement coupé masquerait tout). */
export const LIGNES_MINIMUM = 100;

/**
 * Ce qui change pour chaque pièce dont le lien vient de ce marchand : `disponible` (true, false) et la raison. Une pièce absente du
 * flux est indisponible (retirée du site). La pièce est retrouvée par sa variante, sinon son produit Awin, sinon sa page produit.
 * Une pièce d'un autre marchand, ou dont le lien ne donne aucune de ces clés, n'est pas touchée.
 *
 * `marchand` (09/12/2026, un flux par partenaire) : l'identifiant Awin du flux lu. Indispensable dès qu'il y a deux partenaires :
 * sans lui, et pour un flux sans colonne `advertiser_id`, les pièces de l'autre partenaire seraient dites « absentes du flux ».
 *
 * @param {any[]} pieces
 * @param {Record<string, string>[]} lignes
 * @param {string | null} [marchand]
 */
export function decider(pieces, lignes, marchand = null) {
  const { parVariante, parPage, parProduit, photos, marchands, lisibles } = indexerFlux(lignes);
  if (lisibles < LIGNES_MINIMUM) throw new Error(`Flux incomplet : ${lisibles} lignes lisibles (au moins ${LIGNES_MINIMUM} attendues). Rien n'est écrit.`);
  const resultats = [];
  for (const p of pieces) {
    const l = lireLienAffiliation(p.lien_affiliation);
    if (!l) continue;
    if (marchand ? l.marchand !== String(marchand) : marchands.size && !marchands.has(l.marchand)) continue;
    const [carte, cle, k] = l.variante
      ? [parVariante, l.variante, `v:${l.variante}`]
      : l.produit
        ? [parProduit, l.produit, `a:${l.produit}`]
        : l.page
          ? [parPage, l.page, `p:${l.page}`]
          : [null, null, null];
    if (!carte) continue;
    const etat = carte.get(cle);
    const dispo = etat === true;
    const raison = etat === undefined ? "absente du flux" : etat ? "en stock" : "en rupture";
    resultats.push({ id: p.id, nom: p.name, variante: l.variante ?? l.produit ?? l.page, avant: p.affiliation_disponible ?? null, apres: dispo, raison, photo: photos.get(k) ?? null });
  }
  return resultats;
}

/**
 * L'empreinte d'une adresse de photo (8 caractères), portée par le nom du fichier détouré : la photo n'est détourée de nouveau que si
 * le partenaire en change. FNV-1a, sans dépendance — l'empreinte n'a pas à être secrète, seulement stable.
 */
export function empreintePhoto(url) {
  let h = 0x811c9dc5;
  for (let i = 0; i < url.length; i++) {
    h ^= url.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** Faut-il (re)détourer la photo de cette pièce ? Oui sans visuel partenaire, ou si le visuel vient d'une autre photo. */
export const aDetourer = (photo, visuelActuel) => Boolean(photo) && !String(visuelActuel ?? "").includes(`-${empreintePhoto(photo)}.`);
