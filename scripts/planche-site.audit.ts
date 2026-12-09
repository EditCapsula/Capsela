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
 * Lui : la tenue « pluie, 4° » du film. Elle : la tenue de la photo elle-rue-pluie (09/12/2026, demandé : la photo portée du premier
 * écran est celle de la rue sous la pluie) — « Voir les pièces » montre exactement la tenue de la photo. Avant : la tenue du samedi soir.
 */
const TENUES: Record<"homme" | "femme", Piece[]> = {
  homme: [
    { fichier: "p-manteau.webp", id: 848, cat: "manteau", subtype: "Manteau long", name: "Manteau long", ratio: 0.657 },
    { fichier: "p-chemise.webp", id: 1360, cat: "haut", subtype: "Chemise", name: "Chemise en popeline bleu ciel", ratio: 0.871 },
    { fichier: "p-pantalon.webp", id: 1361, cat: "pantalon", subtype: "Pantalon", name: "Pantalon à pinces beige", ratio: 0.517 },
    { fichier: "p-bottines.webp", id: 813, cat: "chaussures", subtype: "Bottines", name: "Bottines en cuir / Chelsea", ratio: 1.152 },
    { fichier: "p-echarpe.webp", id: 853, cat: "accessoire", name: "Écharpe épaisse", ratio: 0.63, accessoireType: "Écharpe" },
  ],
  femme: [
    { fichier: "cf-manteau.webp", id: 584, cat: "manteau", subtype: "Manteau", name: "Manteau droit en laine camel", ratio: 0.657 },
    { fichier: "cf-pull.webp", id: 343, cat: "haut", subtype: "Pull", name: "Pull col roulé fin noir", ratio: 0.679 },
    { fichier: "cf-pantalon.webp", id: 159, cat: "pantalon", subtype: "Pantalon", name: "Pantalon large à pinces beige", ratio: 0.445 },
    { fichier: "cf-bottines.webp", id: 588, cat: "chaussures", subtype: "Bottines", name: "Bottines en cuir cognac", ratio: 0.923 },
    { fichier: "cf-cabas.webp", id: 52, cat: "sac", name: "Cabas en cuir cognac", ratio: 0.735 },
    { fichier: "cf-foulard.webp", id: 737, cat: "accessoire", name: "Foulard en soie terracotta", ratio: 0.661, accessoireType: "Foulard" },
  ],
};

/*
 * LES PLANCHES DU LANCEMENT (09/12/2026, briefs « Optimiser le site vitrine » et « Retravailler les visuels ») :
 *   · le hero sur téléphone : le contexte de l'accueil de l'app (« hero-home », 4 pièces au plus, resserré) — la robe et le manteau côte à
 *     côte, le sac et les bottines dans l'espace libre, sans les collants ; l'ordinateur garde la planche ample (« look-detail ») ;
 *   · la veste camel dans une tenue (la même pièce, 709, que la photo elle-dressing et que la pièce détourée) ;
 *   (la tenue complétée par une pièce partenaire est posée en HTML, en deux groupes légendés : construire.mjs, compoPartenaire.)
 */
const VESTE: Piece = { fichier: "veste-camel.webp", id: 709, cat: "veste", subtype: "Veste", name: "Veste courte en laine camel", ratio: 0.948 };
const PULL: Piece = { fichier: "cf-pull.webp", id: 343, cat: "haut", subtype: "Pull", name: "Pull col roulé fin noir", ratio: 0.679 };
const PANTALON: Piece = { fichier: "cf-pantalon.webp", id: 159, cat: "pantalon", subtype: "Pantalon", name: "Pantalon large à pinces beige", ratio: 0.445 };
const BOTTINES: Piece = { fichier: "cf-bottines.webp", id: 588, cat: "chaussures", subtype: "Bottines", name: "Bottines en cuir cognac", ratio: 0.923 };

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
    // 4 pièces au plus sur téléphone (maxPieces du contexte, appliqué par l'écran de l'app) : sans l'écharpe ni les collants.
    hommeMobile: planche(TENUES.homme.filter((p) => p.cat !== "accessoire"), "hero-home"),
    femmeMobile: planche(TENUES.femme.filter((p) => p.cat !== "accessoire"), "hero-home"),
    veste: planche([VESTE, PULL, PANTALON, BOTTINES]),
  };
  writeFileSync("site/planche-accueil.json", JSON.stringify(sortie, null, 2) + "\n");
  console.log(JSON.stringify(Object.fromEntries(Object.entries(sortie).filter(([k]) => !k.startsWith("_") && k !== "contexte").map(([k, v]) => [k, (v as { pieces: { fichier: string }[] }).pieces.map((p) => p.fichier)]))));
});
