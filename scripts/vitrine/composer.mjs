// LA MISE EN SCÈNE DES VISUELS DES STORES (04/12/2026, choisie par la propriétaire : fond crème, une accroche en Bodoni, la capture dans un
// cadre de téléphone). Pour chaque capture de scripts/vitrine/captures.mjs : un visuel App Store (iPhone 6,9 pouces, 1290 × 2796) et un
// visuel Google Play (1080 × 1920), puis une planche qui les montre tous pour validation. Les accroches sont à valider par la
// propriétaire avant tout dépôt sur les stores. Usage : node scripts/vitrine/composer.mjs <captures> <sortie>
import { createRequire } from "module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";

// Playwright : celui du projet sur GitHub (installé par le workflow), celui de la machine ailleurs.
const { chromium } = createRequire(import.meta.url)("playwright");

const CAPTURES = process.argv[2] || "sorties/captures";
const SORTIE = process.argv[3] || "sorties/stores";
const FONTS = path.resolve("src/app/fonts");

/**
 * L'accroche de chaque écran : deux temps, le second en italique. En prune, Bodoni en gras (11/12/2026, demandé par la propriétaire :
 * « la typo doit être prune et la graisse ne rend pas lisible le texte » — en 500, les déliés du Bodoni disparaissaient en vignette).
 */
const ACCROCHES = {
  "1-tenue": ["Ta tenue du jour,", "composée pour toi"],
  "2-dressing": ["Tout ton dressing,", "sous les yeux"],
  "3-capsule": ["Une capsule", "à ton style"],
  "4-valise": ["Ta valise,", "prête en un instant"],
  "5-style": ["Un style", "qui te ressemble"],
  // 05/12/2026 : l'onglet « L'esprit du séjour » de la valise. Accroche à valider par la propriétaire, comme les autres.
  "6-esprit": ["Des conseils", "pour chaque voyage"],
};
const FORMATS = { apple: [1290, 2796], google: [1080, 1920] };

const police = (fichier) => `data:font/woff2;base64,${readFileSync(path.join(FONTS, fichier)).toString("base64")}`;
const CSS_POLICES = `
@font-face{font-family:Bodoni;src:url(${police("BodoniModa.woff2")}) format("woff2");font-style:normal;font-weight:400 900}
@font-face{font-family:Bodoni;src:url(${police("BodoniModa-Italic.woff2")}) format("woff2");font-style:italic;font-weight:400 900}
@font-face{font-family:Manrope;src:url(${police("Manrope.woff2")}) format("woff2");font-weight:200 800}`;

function page(capture, [a, b], [l, h]) {
  const image = `data:image/png;base64,${readFileSync(capture).toString("base64")}`;
  // Le téléphone occupe ~72 % de la hauteur ; l'accroche, le haut. Unités relatives à la largeur : un seul gabarit pour les deux formats.
  const largeurTel = Math.round(Math.min(l * 0.78, (h * 0.74) / (932 / 430)));
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS_POLICES}
  *{margin:0;box-sizing:border-box}
  body{width:${l}px;height:${h}px;background:#f3eee5;display:flex;flex-direction:column;align-items:center;overflow:hidden}
  h1{font-family:Bodoni;font-weight:700;color:#4e2a32;text-align:center;font-size:${Math.round(l * 0.078)}px;line-height:1.08;margin-top:${Math.round(h * 0.07)}px;letter-spacing:-0.01em}
  h1 em{display:block;color:#4e2a32;font-style:italic;font-weight:600}
  .tel{margin-top:${Math.round(h * 0.045)}px;width:${largeurTel}px;border-radius:${Math.round(largeurTel * 0.12)}px;padding:${Math.round(largeurTel * 0.028)}px;background:#1d1a16;box-shadow:0 ${Math.round(l * 0.03)}px ${Math.round(l * 0.07)}px rgba(29,26,22,.22)}
  .tel img{display:block;width:100%;border-radius:${Math.round(largeurTel * 0.095)}px}
  </style></head><body><h1>${a}<em>${b}</em></h1><div class="tel"><img src="${image}"></div></body></html>`;
}

const browser = await chromium.launch();
const produits = [];
for (const genre of ["femme", "homme"]) {
  for (const [ecran, accroche] of Object.entries(ACCROCHES)) {
    const capture = path.join(CAPTURES, `${genre}-${ecran}.png`);
    if (!existsSync(capture)) {
      console.log(`absente : ${capture}`);
      continue;
    }
    for (const [store, [l, h]] of Object.entries(FORMATS)) {
      const dossier = path.join(SORTIE, store);
      mkdirSync(dossier, { recursive: true });
      const ctx = await browser.newContext({ viewport: { width: l, height: h }, deviceScaleFactor: 1 });
      const p = await ctx.newPage();
      await p.setContent(page(capture, accroche, [l, h]), { waitUntil: "load" });
      await p.evaluate(() => document.fonts.ready);
      const fichier = path.join(dossier, `${genre}-${ecran}.png`);
      await p.screenshot({ path: fichier });
      await ctx.close();
      produits.push({ store, genre, ecran, fichier });
      console.log(fichier);
    }
  }
}

// La planche de validation : les visuels App Store, femme puis homme.
const cartes = produits
  .filter((x) => x.store === "apple")
  .map((x) => `<figure><img src="data:image/png;base64,${readFileSync(x.fichier).toString("base64")}"><figcaption>${x.genre} · ${x.ecran}</figcaption></figure>`)
  .join("");
const planche = `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;padding:30px;background:#e9e2d6;font:600 20px system-ui}
.g{display:grid;grid-template-columns:repeat(6,300px);gap:24px}img{width:300px;display:block;border-radius:12px}figcaption{margin-top:8px}</style></head>
<body><div class="g">${cartes}</div></body></html>`;
writeFileSync(path.join(SORTIE, "planche.html"), planche);
const ctx = await browser.newContext({ viewport: { width: 2030, height: 900 } });
const p = await ctx.newPage();
await p.setContent(planche, { waitUntil: "load" });
await p.screenshot({ path: path.join(SORTIE, "planche.png"), fullPage: true });
await browser.close();
console.log(`${produits.length} visuels, planche : ${path.join(SORTIE, "planche.png")}`);
