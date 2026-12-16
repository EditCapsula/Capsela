import { test } from "vitest";
import { writeFileSync } from "node:fs";
import { composerFlatLay, hauteurDuContexte, type ContexteFlatLay } from "../src/lib/flatLay";
import { choisirTemplate } from "../src/lib/flatLayTemplates";
import type { CategoryKey } from "../src/lib/types";

/*
 * LA PLANCHE DE L'ACCUEIL DU SITE VITRINE (07/12/2026, demandé : « une composition plus premium, les pièces sont trop éloignées »).
 * Le site ne compose rien lui-même : cette planche sort du MÊME moteur que l'app (composerFlatLay, règle « une seule règle de
 * composition des looks », CLAUDE.md), sur les pièces rognées de site/medias (ratio = largeur / hauteur de la pièce visible).
 * Lancer après tout changement de pièces ou du moteur :
 *   npx vitest run --config vitest.audit.config.mts scripts/planche-site.audit.ts
 * Écrit site/planche-accueil.json, lu par site/construire.mjs. Aucune lecture de la base.
 */
type Piece = { fichier: string; id: number; cat: CategoryKey; subtype?: string; name: string; ratio: number; accessoireType?: string };

/**
 * LES TENUES DU PREMIER ÉCRAN (09/12/2026, demandé : « des photos qui font moins IA, puis chercher dans la base des pièces qui leur
 * correspondent pour rendre l'expérience réelle »). Deux vraies photos Pexels (site/README.md, « Photos tierces ») ; « Voir les pièces »
 * montre les pièces du catalogue qui leur correspondent à 85 % au moins (audit du 09/12/2026). Cinq pièces manquaient et ont été
 * ajoutées au catalogue ce jour-là (1374 à 1378), visuels générés puis validés contre la photo. Avant : les tenues « pluie » du film.
 */
const TENUES: Record<"homme" | "femme", Piece[]> = {
  homme: [
    { fichier: "hh-blazer.webp", id: 1374, cat: "veste", subtype: "Blazer", name: "Blazer ample anthracite", ratio: 0.848 },
    { fichier: "hh-chemise.webp", id: 610, cat: "haut", subtype: "Chemise", name: "Chemise rayée", ratio: 0.918 },
    { fichier: "hh-pantalon.webp", id: 1375, cat: "pantalon", subtype: "Pantalon", name: "Pantalon barrel marron", ratio: 0.51 },
    { fichier: "hh-mocassins.webp", id: 1229, cat: "chaussures", subtype: "Mocassins", name: "Mocassins contemporains", ratio: 1.81 },
    { fichier: "hh-pochette.webp", id: 1376, cat: "sac", name: "Grande pochette en cuir bordeaux", ratio: 1.733 },
  ],
  femme: [
    { fichier: "hf-blazer.webp", id: 1377, cat: "veste", subtype: "Blazer", name: "Blazer croisé vichy", ratio: 0.758 },
    { fichier: "hf-debardeur.webp", id: 450, cat: "haut", subtype: "Débardeur", name: "Débardeur côte fin", ratio: 0.627 },
    { fichier: "hf-jean.webp", id: 824, cat: "pantalon", subtype: "Jean", name: "Jean wide leg", ratio: 0.554 },
    { fichier: "hf-sandales.webp", id: 1378, cat: "chaussures", subtype: "Sandales", name: "Sandales à brides et petit talon", ratio: 1.852 },
    { fichier: "hf-sac.webp", id: 781, cat: "sac", name: "Sac à main structuré", ratio: 1.0 },
  ],
};

/*
 * LES PLANCHES DU LANCEMENT (09/12/2026, briefs « Optimiser le site vitrine » et « Retravailler les visuels ») :
 *   · le hero sur téléphone : le contexte de l'accueil de l'app (« hero-home », 4 pièces au plus, resserré) — la robe et le manteau côte à
 *     côte, le sac et les bottines dans l'espace libre, sans les collants ; l'ordinateur garde la planche ample (« look-detail ») ;
 *   · la veste camel dans une tenue (la même pièce, 709, que la photo elle-dressing et que la pièce détourée) ;
 *   (la tenue complétée par une pièce partenaire est posée en HTML, en deux groupes légendés : construire.mjs, compoPartenaire.)
 */
// 09/12/2026 : la séquence « dressing » suit le pull de la photo Pexels 7585641 (pièce 1379, ajoutée au catalogue ce jour-là).
const PULL_CORAIL: Piece = { fichier: "pull-corail.webp", id: 1379, cat: "haut", subtype: "Pull", name: "Pull ajouré corail", ratio: 0.883 };
const CABAS: Piece = { fichier: "cf-cabas.webp", id: 52, cat: "sac", name: "Cabas en cuir cognac", ratio: 0.735 };
const PANTALON: Piece = { fichier: "cf-pantalon.webp", id: 159, cat: "pantalon", subtype: "Pantalon", name: "Pantalon large à pinces beige", ratio: 0.445 };
const BOTTINES: Piece = { fichier: "cf-bottines.webp", id: 588, cat: "chaussures", subtype: "Bottines", name: "Bottines en cuir cognac", ratio: 0.923 };
/*
 * LA SÉQUENCE DU DRESSING POUR UN HOMME (11/12/2026, brief « site vitrine » : « pour Homme, utilise les visuels disponibles correspondant au
 * même vêtement masculin sur les trois étapes »). La photo Pexels 7621039 (site/README.md), un homme qui photographie sa chemise à carreaux ;
 * la pièce 1470, ajoutée au catalogue le même jour pour elle, visuel généré puis validé contre la photo par la propriétaire (« ok pour le
 * visuel ») et détouré dans p-chemise-carreaux. Ratio mesuré sur la partie visible du fichier.
 */
const CHEMISE_CARREAUX: Piece = { fichier: "p-chemise-carreaux.webp", id: 1470, cat: "haut", subtype: "Chemise", name: "Chemise à carreaux bleue à poches", ratio: 0.845 };
const PANTALON_HOMME: Piece = { fichier: "p-pantalon.webp", id: 128, cat: "pantalon", subtype: "Pantalon", name: "Pantalon à pinces beige", ratio: 0.514 };
const CHELSEA: Piece = { fichier: "p-bottines.webp", id: 702, cat: "chaussures", subtype: "Bottines", name: "Chelsea boots marron", ratio: 1.153 };
const MANTEAU_CAMEL: Piece = { fichier: "p-manteau.webp", id: 370, cat: "manteau", name: "Manteau long camel", ratio: 0.654 };

test("planches de l'accueil du site", () => {
  const contexte: ContexteFlatLay = (process.env.CONTEXTE as ContexteFlatLay) || "look-detail"; // arbitré le 07/12/2026 : la composition de la fiche d'un look, plus dense que celle de l'accueil
  const planche = (pieces: Piece[], ctx: ContexteFlatLay = contexte) => {
    const h = hauteurDuContexte(ctx);
    const template = ctx === "hero-home" ? null : choisirTemplate(pieces.map((p) => ({ cat: p.cat, subtype: p.subtype, name: p.name })));
    const composees = composerFlatLay(pieces.map(({ id, cat, ratio, accessoireType }) => ({ id, cat, ratio, accessoireType })), pieces.map((p) => p.id).join("."), { contexte: ctx, template, hauteurZone: h }).pieces;
    return { template, hauteur: h, pieces: composees.map((p) => ({ fichier: pieces.find((x) => x.id === p.id)!.fichier, x: p.x, y: p.y, l: p.l, h: p.h, angle: p.angle, z: p.z })) };
  };
  const sortie = {
    _note: "Généré par scripts/planche-site.audit.ts (moteur composerFlatLay de l'app) — ne pas modifier à la main.",
    contexte,
    homme: planche(TENUES.homme),
    femme: planche(TENUES.femme),
    // Sur téléphone, toute la tenue, le sac compris (16/12/2026, signalé : « on ne voit pas la pochette pour l'homme et on ne voit pas le
    // sac pour la femme »). La limite de 4 pièces venait de l'ancien maxPieces de l'accueil, que la règle commune du 05/11/2026 a levée.
    hommeMobile: planche(TENUES.homme, "hero-home"),
    femmeMobile: planche(TENUES.femme, "hero-home"),
    veste: planche([PULL_CORAIL, PANTALON, BOTTINES, CABAS]),
    vesteHomme: planche([CHEMISE_CARREAUX, PANTALON_HOMME, CHELSEA, MANTEAU_CAMEL]),
  };
  writeFileSync("site/planche-accueil.json", JSON.stringify(sortie, null, 2) + "\n");
  console.log(JSON.stringify(Object.fromEntries(Object.entries(sortie).filter(([k]) => !k.startsWith("_") && k !== "contexte").map(([k, v]) => [k, (v as { pieces: { fichier: string }[] }).pieces.map((p) => p.fichier)]))));
});
