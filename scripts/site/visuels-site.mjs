/*
 * LES PIÈCES DU SITE VITRINE, PLUS NETTES ET PLUS RÉALISTES (09/12/2026, piste 3 validée par la propriétaire : « réexporter les pièces
 * depuis les originaux du catalogue en double résolution ; garder les pièces entières ; pour les pièces à refaire, une matière visible,
 * un cuir mat, des plis naturels et une lumière de studio douce »).
 *
 * Pour chaque pièce de visuels-site.json : l'original PUBLIC du catalogue est téléchargé tel quel (originaux/), puis, si `refaire`, une
 * version photographique est générée avec l'original pour référence (refaites/, fond transparent si le modèle l'accepte). Rien n'est
 * écrit en base ni dans le stockage : le catalogue n'est jamais modifié ; tout part en artefact du workflow, à valider avant usage.
 *
 * Variables : OPENAI_API_KEY (secret du dépôt, seulement pour `refaire`), SORTIE (dossier), SEULEMENT (facultatif : fichiers séparés par
 * des virgules).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const spec = JSON.parse(await (await import("node:fs/promises")).readFile(new URL("./visuels-site.json", import.meta.url), "utf8"));
const sortie = process.env.SORTIE || "sorties-site";
const seulement = (process.env.SEULEMENT || "").split(",").map((s) => s.trim()).filter(Boolean);
const MODELE = process.env.MODELE || "gpt-image-2";
mkdirSync(join(sortie, "originaux"), { recursive: true });
mkdirSync(join(sortie, "refaites"), { recursive: true });

const consigne = (p) =>
  `Professional e-commerce packshot of exactly the garment in the reference image: ${p.description}. Keep the same cut, colour, proportions and details; do not redesign it. ` +
  "Make it look truly photographed, not rendered: visible fabric texture and weave, natural soft folds and creases, realistic seams and stitching, matte leather without plastic sheen. " +
  "Soft diffused studio light from the upper left, a faint natural contact shadow. Front view, centred, the whole item fully visible with generous margin, nothing cropped. " +
  "Plain transparent background. No hanger, no mannequin, no person, no text, no logo, no props.";

const rapport = [];
for (const p of spec.pieces.filter((x) => !seulement.length || seulement.includes(x.fichier))) {
  const r = await fetch(spec.base + p.chemin);
  if (!r.ok) {
    rapport.push(`${p.fichier} : original introuvable (${r.status})`);
    continue;
  }
  const octets = Buffer.from(await r.arrayBuffer());
  writeFileSync(join(sortie, "originaux", `${p.fichier}.webp`), octets);
  if (!spec.refaire || !process.env.OPENAI_API_KEY) {
    rapport.push(`${p.fichier} : original gardé`);
    continue;
  }
  const essai = async (transparent) => {
    const form = new FormData();
    form.append("model", MODELE);
    form.append("prompt", consigne(p));
    form.append("size", p.taille);
    form.append("quality", "high");
    if (transparent) form.append("background", "transparent");
    form.append("image[]", new Blob([octets], { type: "image/webp" }), `${p.fichier}.webp`);
    return fetch("https://api.openai.com/v1/images/edits", { method: "POST", headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, body: form });
  };
  let res = await essai(true);
  let transparent = true;
  if (!res.ok) {
    const texte = await res.text();
    if (/background/i.test(texte)) {
      transparent = false;
      res = await essai(false);
    } else {
      rapport.push(`${p.fichier} : génération refusée (${res.status}) ${texte.slice(0, 200)}`);
      continue;
    }
  }
  if (!res.ok) {
    rapport.push(`${p.fichier} : génération refusée (${res.status}) ${(await res.text()).slice(0, 200)}`);
    continue;
  }
  const json = await res.json();
  writeFileSync(join(sortie, "refaites", `${p.fichier}.png`), Buffer.from(json.data[0].b64_json, "base64"));
  rapport.push(`${p.fichier} : refaite (${transparent ? "fond transparent" : "fond uni"})`);
}
writeFileSync(join(sortie, "rapport.txt"), rapport.join("\n") + "\n");
console.log(rapport.join("\n"));
