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
const PIECES: { fichier: string; id: number; cat: CategoryKey; subtype?: string; name: string; ratio: number; accessoireType?: string }[] = [
  { fichier: "p-manteau.webp", id: 848, cat: "manteau", subtype: "Manteau long", name: "Manteau long", ratio: 0.652 },
  { fichier: "p-chemise.webp", id: 1360, cat: "haut", subtype: "Chemise", name: "Chemise en popeline bleu ciel", ratio: 0.87 },
  { fichier: "p-pantalon.webp", id: 1361, cat: "pantalon", subtype: "Pantalon", name: "Pantalon à pinces beige", ratio: 0.51 },
  { fichier: "p-bottines.webp", id: 813, cat: "chaussures", subtype: "Bottines", name: "Bottines en cuir / Chelsea", ratio: 1.158 },
  { fichier: "p-echarpe.webp", id: 853, cat: "accessoire", name: "Écharpe épaisse", ratio: 0.626, accessoireType: "Écharpe" },
];

test("planche de l'accueil du site", () => {
  const contexte: ContexteFlatLay = (process.env.CONTEXTE as ContexteFlatLay) || "look-detail" // arbitré le 07/12/2026 : la composition de la fiche d'un look, plus dense que celle de l'accueil;
  const template = contexte === "hero-home" ? null : choisirTemplate(PIECES.map((p) => ({ cat: p.cat, subtype: p.subtype, name: p.name })));
  const hauteur = hauteurDuContexte(contexte);
  const { pieces } = composerFlatLay(PIECES.map(({ id, cat, ratio, accessoireType }) => ({ id, cat, ratio, accessoireType })), "848.1360.1361.813.853", { contexte, template, hauteurZone: hauteur });
  const sortie = {
    _note: "Généré par scripts/planche-site.audit.ts (moteur composerFlatLay de l'app) — ne pas modifier à la main.",
    contexte,
    template,
    hauteur,
    pieces: pieces.map((p) => ({ fichier: PIECES.find((x) => x.id === p.id)!.fichier, x: p.x, y: p.y, l: p.l, h: p.h, angle: p.angle, z: p.z })),
  };
  writeFileSync("site/planche-accueil.json", JSON.stringify(sortie, null, 2) + "\n");
  console.log(JSON.stringify(sortie));
});
