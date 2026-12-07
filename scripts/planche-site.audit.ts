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

/** Lui : la tenue « pluie, 4° » du film. Elle (07/12/2026, onglet Femme / Homme) : la tenue planifiée du samedi soir. */
const TENUES: Record<"homme" | "femme", Piece[]> = {
  homme: [
    { fichier: "p-manteau.webp", id: 848, cat: "manteau", subtype: "Manteau long", name: "Manteau long", ratio: 0.652 },
    { fichier: "p-chemise.webp", id: 1360, cat: "haut", subtype: "Chemise", name: "Chemise en popeline bleu ciel", ratio: 0.87 },
    { fichier: "p-pantalon.webp", id: 1361, cat: "pantalon", subtype: "Pantalon", name: "Pantalon à pinces beige", ratio: 0.51 },
    { fichier: "p-bottines.webp", id: 813, cat: "chaussures", subtype: "Bottines", name: "Bottines en cuir / Chelsea", ratio: 1.158 },
    { fichier: "p-echarpe.webp", id: 853, cat: "accessoire", name: "Écharpe épaisse", ratio: 0.626, accessoireType: "Écharpe" },
  ],
  femme: [
    { fichier: "pf-robe.webp", id: 1075, cat: "robe", subtype: "Robe", name: "Robe blazer cintrée", ratio: 0.601 },
    { fichier: "pf-manteau.webp", id: 819, cat: "manteau", subtype: "Manteau", name: "Manteau droit mi-long", ratio: 0.56 },
    { fichier: "pf-bottines.webp", id: 1175, cat: "chaussures", subtype: "Bottines", name: "Bottines à talon architectural", ratio: 1.177 },
    { fichier: "pf-sac.webp", id: 942, cat: "sac", name: "Sac structuré petit format", ratio: 0.907 },
    { fichier: "pf-collants.webp", id: 497, cat: "accessoire", name: "Collants semi-opaques 30–40 DEN", ratio: 0.295, accessoireType: "Collants" },
  ],
};

test("planches de l'accueil du site", () => {
  const contexte: ContexteFlatLay = (process.env.CONTEXTE as ContexteFlatLay) || "look-detail"; // arbitré le 07/12/2026 : la composition de la fiche d'un look, plus dense que celle de l'accueil
  const hauteur = hauteurDuContexte(contexte);
  const planche = (pieces: Piece[]) => {
    const template = contexte === "hero-home" ? null : choisirTemplate(pieces.map((p) => ({ cat: p.cat, subtype: p.subtype, name: p.name })));
    const composees = composerFlatLay(pieces.map(({ id, cat, ratio, accessoireType }) => ({ id, cat, ratio, accessoireType })), pieces.map((p) => p.id).join("."), { contexte, template, hauteurZone: hauteur }).pieces;
    return { template, hauteur, pieces: composees.map((p) => ({ fichier: pieces.find((x) => x.id === p.id)!.fichier, x: p.x, y: p.y, l: p.l, h: p.h, angle: p.angle, z: p.z })) };
  };
  const sortie = {
    _note: "Généré par scripts/planche-site.audit.ts (moteur composerFlatLay de l'app) — ne pas modifier à la main.",
    contexte,
    homme: planche(TENUES.homme),
    femme: planche(TENUES.femme),
  };
  writeFileSync("site/planche-accueil.json", JSON.stringify(sortie, null, 2) + "\n");
  console.log(JSON.stringify({ homme: sortie.homme.pieces.length, femme: sortie.femme.pieces.length, templates: [sortie.homme.template, sortie.femme.template] }));
});
