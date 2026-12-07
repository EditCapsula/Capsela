/*
 * LE SITE VITRINE DE CAPSELA (07/12/2026) — construit en pages HTML statiques dans site/dist, sans dépendance :
 *   node --experimental-strip-types site/construire.mjs
 *
 * - site/dist/index.html (français) et site/dist/en/index.html (anglais), depuis site/textes.mjs ;
 * - site/dist/legal/<slug>.html : les textes légaux de docs/legal, lus par le MÊME lecteur de Markdown que l'app
 *   (src/lib/legal/markdown.ts) — une seule source pour l'app et le site ;
 * - site/medias copié dans site/dist/medias.
 *
 * L'IDENTITÉ CAPSELA (07/12/2026, arbitré : « le site doit avoir sa propre identité ») : l'en-tête de l'app (logo au centre), ses
 * titres d'écran à point final, sa planche « Pour ton quotidien » sur le fond rosé du hero, ses boutons en capitales espacées, ses
 * cartes d'occasions. Les chapitres alternent photo éditoriale et vraie capture de l'app, sans animation de liste.
 *
 * L'application n'est pas concernée : ce dossier n'est ni importé par l'app ni construit par `npm run build`.
 * Mise en ligne : un second projet Vercel dont le dossier racine est `site` (cf. site/README.md).
 */
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { EMAIL_CONTACT, LIEN_GOOGLE_PLAY, TEXTES } from "./textes.mjs";
import { lireMarkdown } from "../src/lib/legal/markdown.ts";
import { DOCUMENTS_LEGAUX } from "../src/lib/legal/documents.ts";

const ICI = dirname(fileURLToPath(import.meta.url));
/** La planche de l'accueil, composée par le moteur de l'app (scripts/planche-site.audit.ts) : le site ne fait que la poser. */
const PLANCHE = JSON.parse(readFileSync(join(ICI, "planche-accueil.json"), "utf8"));
const planche = () =>
  `<div class="planche" style="aspect-ratio: 100 / ${PLANCHE.hauteur}">${PLANCHE.pieces
    .map(
      (p) =>
        `<img class="pl" src="/medias/${p.fichier}" alt="" style="left:${p.x.toFixed(2)}%;top:${((p.y / PLANCHE.hauteur) * 100).toFixed(2)}%;width:${p.l.toFixed(2)}%;aspect-ratio:${p.l.toFixed(2)} / ${p.h.toFixed(2)};z-index:${p.z};transform:translate(-50%,-50%)${p.angle ? ` rotate(${p.angle}deg)` : ""}">`
    )
    .join("")}</div>`;
const DIST = join(ICI, "dist");

const echapper = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** « *texte* » en italique terracotta, « \n » en retour à la ligne ; tout le reste échappé. */
const titre = (s) =>
  echapper(s)
    .replace(/ ([?!:;])/g, "&nbsp;$1") // typographie française : jamais un « ? » seul en début de ligne
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\n/g, "<br>");

const LOGO = (claire) => `<img class="logo" src="/medias/${claire ? "capsela-logo-claire.png" : "capsela-logo.png"}" alt="Capsela" width="150" height="40">`;

/** Les boutons de téléchargement, dans le style des boutons de l'app : pleine terracotta, capitales espacées. */
const BOUTONS = (t) => `<div class="boutons">
  <a class="bouton bouton-plein" href="${LIEN_GOOGLE_PLAY}" rel="noopener">${echapper(t.hero.googlePlay)}</a>
  <span class="bouton bouton-filet" aria-disabled="true">${echapper(t.hero.appStore)}</span>
</div>`;

function entete(t) {
  const n = t.nav;
  return `<header class="entete">
  <nav class="entete-liens" aria-label="${t.langue === "fr" ? "Navigation principale" : "Main navigation"}">
    <a href="#dressing">${echapper(n.dressing)}</a><a href="#tenue">${echapper(n.tenue)}</a><a href="#agenda">${echapper(n.agenda)}</a><a href="#valise">${echapper(n.valise)}</a>
  </nav>
  <a href="${t.langue === "fr" ? "/" : "/en/"}" class="entete-logo">${LOGO(false)}</a>
  <div class="entete-actions">
    <a class="lien-premium" href="#premium">${echapper(n.premium)}</a>
    <a class="langue" href="${t.autreLangue.lien}" hreflang="${t.langue === "fr" ? "en" : "fr"}">${t.autreLangue.libelle}</a>
    <a class="bouton bouton-plein bouton-petit" href="${LIEN_GOOGLE_PLAY}" rel="noopener">${echapper(n.telecharger)}</a>
  </div>
</header>`;
}

function pied(t, prefixeLegal = "/legal/") {
  return `<footer class="pied">
  <div class="pied-haut">${LOGO(true)}<a href="mailto:${EMAIL_CONTACT}">${echapper(t.pied.contact)}</a></div>
  <div class="pied-legal"><span>${echapper(t.pied.legal)}</span>
    ${t.pied.liens.map((l) => `<a href="${prefixeLegal}${l.slug}.html">${echapper(l.libelle)}</a>`).join("\n    ")}
  </div>
  <div class="pied-droits">${echapper(t.pied.droits)}</div>
</footer>`;
}

function document(t, corps, { titrePage, description, canonique }) {
  return `<!doctype html>
<html lang="${t.langue}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${echapper(titrePage)}</title>
<meta name="description" content="${echapper(description)}">
<meta property="og:title" content="${echapper(titrePage)}">
<meta property="og:description" content="${echapper(description)}">
<meta property="og:image" content="/medias/film-affiche.webp">
<meta name="theme-color" content="#f3eee5">
${canonique ? `<link rel="alternate" hreflang="fr" href="/"><link rel="alternate" hreflang="en" href="/en/">` : ""}
<link rel="preload" href="/medias/BodoniModa.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/styles.css">
</head>
<body>
${corps}
</body>
</html>
`;
}

const telephone = (src, alt) => `<div class="telephone"><img src="/medias/${src}" alt="${echapper(alt)}" loading="lazy" width="600" height="1300"></div>`;

function chapitre(c, i) {
  return `<section class="chapitre${i % 2 ? " inverse" : ""}" id="${c.id}">
    <div class="chapitre-visuel${c.ecran ? "" : " sans-ecran"}">
      <img class="chapitre-photo" src="/medias/${c.photo}" alt="${echapper(c.photoAlt)}" loading="lazy" width="900" height="1350">
      ${c.ecran ? telephone(c.ecran, c.ecranAlt) : ""}
    </div>
    <div class="chapitre-texte">
      <p class="sur">${echapper(c.sur)}</p>
      <h2 class="titre">${titre(c.titre)}</h2>
      <p class="texte">${echapper(c.texte)}</p>
      <ul class="tirets">${c.points.map((p) => `<li>${echapper(p)}</li>`).join("")}</ul>
    </div>
  </section>`;
}

function accueil(t) {
  const corps = `${entete(t)}
<main>
  <section class="hero">
    <div class="hero-texte">
      <p class="sur">${echapper(t.hero.sur)}</p>
      <h1 class="titre titre-hero">${titre(t.hero.titre)}</h1>
      <p class="texte">${echapper(t.hero.texte)}</p>
      ${BOUTONS(t)}
    </div>
    <figure class="hero-carte" role="img" aria-label="${echapper(t.hero.carte.alt)}">
      <p class="hero-carte-sur">${echapper(t.hero.carte.sur)}</p>
      <p class="hero-carte-titre">${titre(t.hero.carte.titre)}</p>
      ${planche()}
    </figure>
  </section>

  <section class="manifeste"><p class="titre">${titre(t.manifeste)}</p></section>

  ${t.chapitres.map(chapitre).join("\n  ")}

  <section class="occasions">
    <div class="centre">
      <p class="sur">${echapper(t.occasions.sur)}</p>
      <h2 class="titre">${titre(t.occasions.titre)}</h2>
    </div>
    <ul class="occasions-liste">
      ${t.occasions.liste.map(([cle, libelle]) => `<li><img src="/medias/occasion-${cle}.webp" alt="" loading="lazy" width="480" height="640"><span>${echapper(libelle)}</span></li>`).join("\n      ")}
    </ul>
  </section>

  ${chapitre({ ...t.style, id: "style", points: [] }, 1).replace('<ul class="tirets"></ul>', "")}

  <section class="styles">
    <h2 class="titre centre">${titre(t.style.galerie.titre)}</h2>
    <ul class="styles-liste">
      ${t.style.galerie.liste
        .map(([slug, nom, desc]) => `<li><img src="/medias/style-${slug}.webp" alt="${echapper(`${nom} : ${desc}`)}" loading="lazy" width="480" height="640"><strong>${echapper(nom)}</strong><span>${echapper(desc)}</span></li>`)
        .join("\n      ")}
    </ul>
  </section>

  <section class="film">
    <div class="centre">
      <p class="sur">${echapper(t.film.sur)}</p>
      <h2 class="titre">${titre(t.film.titre)}</h2>
    </div>
    <div class="film-cadre"><video src="/medias/film.mp4" poster="/medias/film-affiche.webp" muted loop playsinline controls preload="none" aria-label="${echapper(t.film.aria)}"></video></div>
  </section>

  <section id="premium" class="premium">
    <p class="sur">${echapper(t.premium.sur)}</p>
    <h2 class="titre">${titre(t.premium.titre)}</h2>
    <p class="texte">${echapper(t.premium.texte)}</p>
    <ul class="avantages">
      ${t.premium.avantages.map((a) => `<li><strong>${echapper(a.titre)}</strong><span>${echapper(a.texte)}</span></li>`).join("\n      ")}
    </ul>
    <p class="prix">${echapper(t.premium.prix)}</p>
  </section>

  <section id="faq" class="faq">
    <h2 class="titre">${titre(t.faq.titre)}</h2>
    ${t.faq.questions.map((q) => `<details><summary>${echapper(q.q)}</summary><p>${echapper(q.r)}</p></details>`).join("\n    ")}
  </section>

  <section class="final">
    <h2 class="titre">${titre(t.final.titre)}</h2>
    ${BOUTONS(t)}
  </section>
</main>
${pied(t)}`;
  return document(t, corps, { titrePage: t.titrePage, description: t.description, canonique: true });
}

/* Les textes légaux : même lecteur que l'app (markdown.ts), rendu ici en HTML échappé. */
function rendreInline(morceaux) {
  return morceaux
    .map((m) => {
      if (m.type === "text") return echapper(m.text);
      if (m.type === "strong") return `<strong>${rendreInline(m.children)}</strong>`;
      if (m.type === "em") return `<em>${rendreInline(m.children)}</em>`;
      if (m.type === "code") return `<code>${echapper(m.text)}</code>`;
      if (m.type === "link") {
        // Un lien vers une page légale de l'app (/legal/x) devient la page du site (/legal/x.html).
        const href = /^\/legal\/[a-z-]+$/.test(m.href) ? `${m.href}.html` : m.href;
        return `<a href="${echapper(href)}">${rendreInline(m.children)}</a>`;
      }
      return "";
    })
    .join("");
}
function rendreBlocs(blocs) {
  return blocs
    .map((b) => {
      if (b.type === "heading") return `<h${b.niveau}>${rendreInline(b.children)}</h${b.niveau}>`;
      if (b.type === "paragraph") return `<p>${rendreInline(b.children)}</p>`;
      if (b.type === "list") return `<${b.ordered ? "ol" : "ul"}>${b.items.map((it) => `<li>${rendreInline(it)}</li>`).join("")}</${b.ordered ? "ol" : "ul"}>`;
      if (b.type === "table")
        return `<div class="tableau"><table><thead><tr>${b.head.map((c) => `<th>${rendreInline(c)}</th>`).join("")}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${rendreInline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
      if (b.type === "quote") return `<blockquote>${rendreInline(b.children)}</blockquote>`;
      if (b.type === "rule") return "<hr>";
      return "";
    })
    .join("\n");
}

function pageLegale(t, doc) {
  const source = readFileSync(join(ICI, "..", "docs", "legal", `${doc.slug}.md`), "utf8");
  const corps = `${entete(t)}
<main class="legal">
${rendreBlocs(lireMarkdown(source))}
</main>
${pied(t)}`;
  return document(t, corps, { titrePage: `${doc.titre} — Capsela`, description: doc.sousTitre, canonique: false });
}

rmSync(DIST, { recursive: true, force: true });
mkdirSync(join(DIST, "en"), { recursive: true });
mkdirSync(join(DIST, "legal"), { recursive: true });
cpSync(join(ICI, "medias"), join(DIST, "medias"), { recursive: true });
cpSync(join(ICI, "styles.css"), join(DIST, "styles.css"));
writeFileSync(join(DIST, "index.html"), accueil(TEXTES.fr));
writeFileSync(join(DIST, "en", "index.html"), accueil(TEXTES.en));
for (const doc of DOCUMENTS_LEGAUX) writeFileSync(join(DIST, "legal", `${doc.slug}.html`), pageLegale(TEXTES.fr, doc));
console.log(`Site construit : 2 accueils, ${DOCUMENTS_LEGAUX.length} pages légales, dans ${DIST}`);
