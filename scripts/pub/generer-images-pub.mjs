/*
 * LES IMAGES DE DÉPART DE LA PUBLICITÉ (07/12/2026, demandé : une vidéo sur l'écran d'accueil, avec des personnes qui utilisent
 * Capsela, la tenue vue à l'écran étant EXACTEMENT celle que porte la personne). Ces images sont animées ensuite dans un outil vidéo
 * (Google Flow / Veo) ; rien n'est écrit en base ni dans le stockage : les PNG sont gardés en artefact du workflow.
 *
 * Pour chaque image de images-pub.json : les visuels des pièces du catalogue (et, pour une scène, le portrait de référence du
 * personnage généré juste avant) partent en images de référence vers /v1/images/edits — c'est ce qui fait porter au personnage les
 * pièces de l'écran, et garde le même visage d'une scène à l'autre. Une image sans référence passe par /v1/images/generations.
 *
 * LES VISAGES RETENUS SONT FIGÉS (07/12/2026) : un portrait de référence validé est gardé dans scripts/pub/references/<nom>.jpg ; il
 * n'est alors plus régénéré, il sert tel quel de référence. Sans ça, chaque nouvelle génération changerait le visage des personnages.
 * Le champ `generer` de images-pub.json limite une exécution aux images nommées (une retouche ne refait pas toute la série).
 *
 * Variables : OPENAI_API_KEY (secret du dépôt), SORTIE (dossier), SEULEMENT (facultatif : noms séparés par des virgules, prime sur
 * `generer`).
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const spec = JSON.parse(readFileSync(new URL("./images-pub.json", import.meta.url), "utf8"));
const cle = process.env.OPENAI_API_KEY;
if (!cle) throw new Error("OPENAI_API_KEY absente.");
const sortie = process.env.SORTIE || "sorties-pub";
const seulementEnv = (process.env.SEULEMENT || "").split(",").map((s) => s.trim()).filter(Boolean);
const seulement = seulementEnv.length ? seulementEnv : Array.isArray(spec.generer) ? spec.generer : [];
const dossierReferences = new URL("./references/", import.meta.url);
const MODELE = process.env.MODELE || "gpt-image-2";
mkdirSync(sortie, { recursive: true });

async function telecharger(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Visuel introuvable (${r.status}) : ${url}`);
  return new Blob([await r.arrayBuffer()], { type: r.headers.get("content-type") || "image/webp" });
}

function consigne(img) {
  const perso = spec.personnages[img.personnage];
  const refs = [
    img.reference ? "The FIRST reference image shows the person: keep exactly the same face, skin tone, hair and body." : "",
    img.pieces.length ? "The other reference images show the exact garments and accessories to wear: reproduce each one faithfully (same type, cut, color, material, details); do not redesign them and add no other visible garment." : "",
  ].filter(Boolean).join(" ");
  return `${spec.style} The person: ${perso}. ${refs} Scene: ${img.prompt} Vertical 2:3 framing, suitable for a 9:16 crop.`;
}

async function generer(img) {
  const references = [];
  if (img.reference) {
    const figee = new URL(`${img.reference}.jpg`, dossierReferences);
    const chemin = join(sortie, `${img.reference}.png`);
    if (existsSync(figee)) references.push({ blob: new Blob([readFileSync(figee)], { type: "image/jpeg" }), nom: `${img.reference}.jpg` });
    else if (existsSync(chemin)) references.push({ blob: new Blob([readFileSync(chemin)], { type: "image/png" }), nom: `${img.reference}.png` });
    else throw new Error(`Référence absente pour ${img.nom} : ${img.reference}`);
  }
  for (const p of img.pieces) references.push({ blob: await telecharger(spec.base + p), nom: p.split("/").pop() });
  const prompt = consigne(img);
  let res;
  if (references.length) {
    const form = new FormData();
    form.append("model", MODELE);
    form.append("prompt", prompt);
    for (const r of references) form.append("image[]", r.blob, r.nom);
    form.append("size", "1024x1536");
    form.append("quality", "high");
    form.append("n", "1");
    res = await fetch("https://api.openai.com/v1/images/edits", { method: "POST", headers: { Authorization: `Bearer ${cle}` }, body: form });
  } else {
    res = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: { Authorization: `Bearer ${cle}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODELE, prompt, size: "1024x1536", quality: "high", n: 1 }),
    });
  }
  const corps = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${img.nom} : refus OpenAI (${res.status}) ${corps?.error?.message ?? ""}`);
  const b64 = corps?.data?.[0]?.b64_json;
  if (!b64) throw new Error(`${img.nom} : réponse sans image.`);
  writeFileSync(join(sortie, `${img.nom}.png`), Buffer.from(b64, "base64"));
  writeFileSync(join(sortie, `${img.nom}.prompt.txt`), prompt);
  console.log(`::notice::${img.nom} : image générée (${references.length} référence(s)).`);
}

let echecs = 0;
for (const img of spec.images) {
  if (seulement.length && !seulement.includes(img.nom)) continue;
  if (existsSync(new URL(`${img.nom}.jpg`, dossierReferences))) {
    console.log(`::notice::${img.nom} : portrait de référence figé, non régénéré.`);
    continue;
  }
  try {
    await generer(img);
  } catch (e) {
    echecs++;
    console.log(`::warning::${e.message}`);
  }
}
if (echecs) process.exitCode = 1;
