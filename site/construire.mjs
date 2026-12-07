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
const GENRES = ["femme", "homme"];
const planche = (genre) =>
  `<div class="planche" style="aspect-ratio: 100 / ${PLANCHE[genre].hauteur}">${PLANCHE[genre].pieces
    .map(
      (p) =>
        `<img class="pl" src="/medias/${p.fichier}" alt="" style="left:${p.x.toFixed(2)}%;top:${((p.y / PLANCHE[genre].hauteur) * 100).toFixed(2)}%;width:${p.l.toFixed(2)}%;aspect-ratio:${p.l.toFixed(2)} / ${p.h.toFixed(2)};z-index:${p.z};transform:translate(-50%,-50%)${p.angle ? ` rotate(${p.angle}deg)` : ""}">`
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

function entete(t, avecGenre = false) {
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
  ${avecGenre ? `<div class="onglets-genre" role="group" aria-label="${echapper(t.genre.aria)}">${GENRES.map((g) => `<button type="button" data-genre-choix="${g}" aria-pressed="${g === "femme"}">${echapper(t.genre[g])}</button>`).join("")}</div>` : ""}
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
<script src="/site.js" defer></script>
</head>
<body>
${corps}
</body>
</html>
`;
}

const telephone = (src, alt) => `<div class="telephone"><img src="/medias/${src}" alt="${echapper(alt)}" loading="lazy" width="600" height="1300"></div>`;

/*
 * L'ONGLET FEMME / HOMME (07/12/2026, demandé : « un tab Femme / Homme, valable pour toutes les strates »). Chaque partie qui change
 * selon le genre est écrite deux fois, marquée data-pour ; site.js et styles.css n'en montrent qu'une (femme par défaut, sans script).
 */
const parGenre = (rendu) => GENRES.map((g) => rendu(g).replace(/^<(\w+)/, `<$1 data-pour="${g}"`)).join("\n");

function chapitre(c, i) {
  const visuel = (g) => {
    const v = c.genres?.[g] ?? {};
    const photo = v.photo ?? c.photo;
    const ecran = v.ecran ?? c.ecran;
    return `<div class="chapitre-visuel${ecran ? "" : " sans-ecran"}">
      <img class="chapitre-photo" src="/medias/${photo}" alt="${echapper(v.photoAlt ?? c.photoAlt)}" loading="lazy" width="900" height="1350">
      ${ecran ? telephone(ecran, c.ecranAlt) : ""}
    </div>`;
  };
  return `<section class="chapitre${i % 2 ? " inverse" : ""}" id="${c.id}">
    <div class="chapitre-visuels">${parGenre(visuel)}</div>
    <div class="chapitre-texte">
      <p class="sur">${echapper(c.sur)}</p>
      <h2 class="titre">${titre(c.titre)}</h2>
      <p class="texte">${echapper(c.texte)}</p>
      ${c.points.length ? `<ul class="tirets">${c.points.map((p) => `<li>${echapper(p)}</li>`).join("")}</ul>` : ""}
    </div>
  </section>`;
}

/** Tes couleurs, ta colorimétrie, ta silhouette : les trois réglages du profil que le moteur lit. */
const PASTILLES = ["#E7DCC8", "#C08A5E", "#9A5B34", "#5A4436", "#A66950", "#C08A85", "#6E3B3A", "#3A4152", "#6E7358", "#9AA389"];
const SAISONS = ["printemps", "ete", "automne", "hiver"];
const SILHOUETTES = ["sablier", "poire", "pomme", "rectangle", "triangle-inverse"];
const COUPES_HOMME = ["ajustees", "droites", "amples"];
function personnalisation(t) {
  const p = t.perso;
  const carte = (classe, titreCarte, texte, visuel) => `<article class="perso-carte ${classe}">
      <div class="perso-visuel">${visuel}</div>
      <h3>${echapper(titreCarte)}</h3>
      <p>${echapper(texte)}</p>
    </article>`;
  return `<section class="perso" id="perso">
    <div class="centre">
      <p class="sur">${echapper(p.sur)}</p>
      <h2 class="titre">${titre(p.titre)}</h2>
      <p class="texte texte-centre">${echapper(p.texte)}</p>
    </div>
    <div class="perso-cartes">
      ${carte("couleurs", p.couleurs.titre, p.couleurs.texte, `<div class="pastilles">${PASTILLES.map((h) => `<span style="background:${h}"></span>`).join("")}</div>`)}
      ${carte("colorimetrie", p.colorimetrie.titre, p.colorimetrie.texte, `<div class="saisons">${SAISONS.map((sn, i) => `<figure><img src="/medias/palette-${sn}.webp" alt="" loading="lazy" width="360" height="480"><figcaption>${echapper(p.colorimetrie.saisons[i])}</figcaption></figure>`).join("")}</div>`)}
      ${parGenre((g) =>
        g === "femme"
          ? carte("silhouette", p.silhouette.femme.titre, p.silhouette.femme.texte, `<div class="silhouettes">${SILHOUETTES.map((n) => `<img src="/medias/silhouette-${n}.webp" alt="" loading="lazy" width="260" height="400">`).join("")}</div>`)
          : carte("silhouette", p.silhouette.homme.titre, p.silhouette.homme.texte, `<div class="saisons">${COUPES_HOMME.map((n, i) => `<figure><img src="/medias/coupe-homme-${n}.webp" alt="" loading="lazy" width="300" height="400"><figcaption>${echapper(p.silhouette.homme.coupes[i])}</figcaption></figure>`).join("")}</div>`)
      )}
    </div>
  </section>`;
}

function accueil(t) {
  const corps = `${entete(t, true)}
<main>
  <section class="hero">
    <div class="hero-texte">
      <p class="sur">${echapper(t.hero.sur)}</p>
      <h1 class="titre titre-hero">${titre(t.hero.titre)}</h1>
      <p class="texte">${echapper(t.hero.texte)}</p>
      ${BOUTONS(t)}
    </div>
    ${parGenre((g) => `<figure class="hero-carte" role="img" aria-label="${echapper(t.hero.cartes[g].alt)}">
      <p class="hero-carte-sur">${echapper(t.hero.cartes[g].sur)}</p>
      <p class="hero-carte-titre">${titre(t.hero.cartes[g].titre)}</p>
      ${planche(g)}
    </figure>`)}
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
    ${parGenre((g) => `<div class="styles-genre">
      <h2 class="titre centre">${titre(t.style.galerie[g].titre)}</h2>
      <ul class="styles-liste">
        ${t.style.galerie[g].liste
          .map(([slug, nom, desc]) => `<li><img src="/medias/style-${g}-${slug}.webp" alt="${echapper(`${nom} : ${desc}`)}" loading="lazy" width="480" height="640"><strong>${echapper(nom)}</strong><span>${echapper(desc)}</span></li>`)
          .join("\n        ")}
      </ul>
    </div>`)}
  </section>

  ${personnalisation(t)}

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
cpSync(join(ICI, "site.js"), join(DIST, "site.js"));
writeFileSync(join(DIST, "index.html"), accueil(TEXTES.fr));
writeFileSync(join(DIST, "en", "index.html"), accueil(TEXTES.en));
for (const doc of DOCUMENTS_LEGAUX) writeFileSync(join(DIST, "legal", `${doc.slug}.html`), pageLegale(TEXTES.fr, doc));
console.log(`Site construit : 2 accueils, ${DOCUMENTS_LEGAUX.length} pages légales, dans ${DIST}`);
