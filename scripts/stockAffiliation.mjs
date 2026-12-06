// LE STOCK DES PIÈCES AFFILIÉES (03/12/2026, demandé : « si une pièce est out of stock, que se passe-t-il ? », puis « prépare-le »).
// Fonctions pures, testées (src/lib/__tests__/stockAffiliation.test.ts) ; le téléchargement et l'écriture sont dans
// verifier-stock-affiliation.mjs.
//
// Un lien d'affiliation Awin (cread.php) porte la page produit du marchand dans `ued`, et la VARIANTE précise dans `?variant=` : c'est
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

/** Le marchand (awinmid) et la variante d'un lien d'affiliation Awin ; null pour un lien qui n'en est pas un. */
export function lireLienAffiliation(lien) {
  try {
    const u = new URL(String(lien).trim());
    if (!/(^|\.)awin1\.com$/.test(u.hostname)) return null;
    const marchand = u.searchParams.get("awinmid");
    const ued = u.searchParams.get("ued");
    if (!marchand || !ued) return null;
    const page = new URL(ued);
    const variante = page.searchParams.get("variant");
    return { marchand, variante: variante && /^\d+$/.test(variante) ? variante : null, page: `${page.origin}${page.pathname}` };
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
export const COLONNES_PHOTO = ["image_link", "merchant_image_url", "large_image", "aw_image_url"];
export function photoDuFlux(ligne) {
  for (const c of COLONNES_PHOTO) {
    const v = (ligne[c] ?? "").trim();
    if (/^https:\/\//.test(v)) return v;
  }
  return null;
}

/** La disponibilité et la photo par variante (colonne `id`, sinon `?variant=` de `link`), et le marchand du flux. */
export function indexerFlux(lignes) {
  const parVariante = new Map();
  const photos = new Map();
  const marchands = new Set();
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
    if (variante) {
      parVariante.set(variante, parVariante.get(variante) === true ? true : d);
      const photo = photoDuFlux(l);
      if (photo && !photos.has(variante)) photos.set(variante, photo);
    }
  }
  return { parVariante, photos, marchands };
}

/** En dessous de ce nombre de lignes lisibles, le flux est tenu pour incomplet : rien n'est écrit (un téléchargement coupé masquerait tout). */
export const LIGNES_MINIMUM = 100;

/**
 * Ce qui change pour chaque pièce dont le lien vient de ce marchand : `disponible` (true, false) et la raison. Une variante absente du
 * flux est indisponible (retirée du site). Une pièce d'un autre marchand, ou sans variante lisible, n'est pas touchée.
 */
export function decider(pieces, lignes) {
  const { parVariante, photos, marchands } = indexerFlux(lignes);
  if (parVariante.size < LIGNES_MINIMUM) throw new Error(`Flux incomplet : ${parVariante.size} variantes lisibles (au moins ${LIGNES_MINIMUM} attendues). Rien n'est écrit.`);
  const resultats = [];
  for (const p of pieces) {
    const l = lireLienAffiliation(p.lien_affiliation);
    if (!l || !l.variante || (marchands.size && !marchands.has(l.marchand))) continue;
    const etat = parVariante.get(l.variante);
    const dispo = etat === true;
    const raison = etat === undefined ? "absente du flux" : etat ? "en stock" : "en rupture";
    resultats.push({ id: p.id, nom: p.name, variante: l.variante, avant: p.affiliation_disponible ?? null, apres: dispo, raison, photo: photos.get(l.variante) ?? null });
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
