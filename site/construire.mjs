/*
 * LE SITE VITRINE DE CAPSELA (07/12/2026) — construit en pages HTML statiques dans site/dist, sans dépendance :
 *   node --experimental-strip-types site/construire.mjs
 *
 * - site/dist/index.html (français) et site/dist/en/index.html (anglais), depuis site/textes.mjs ;
 * - site/dist/legal/<slug>.html : les textes légaux de docs/legal, lus par le MÊME lecteur de Markdown que l'app
 *   (src/lib/legal/markdown.ts) — une seule source pour l'app et le site ;
 * - site/medias copié dans site/dist/medias.
 *
 * L'application n'est pas concernée : ce dossier n'est ni importé par l'app ni construit par `npm run build`.
 * Mise en ligne : un second projet Vercel dont le dossier racine est `site` (cf. site/README.md).
 */
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { EMAIL_CONTACT, LIEN_GOOGLE_PLAY, PIECES_EN_VRAC, PIECES_TENUE, TEXTES } from "./textes.mjs";
import { lireMarkdown } from "../src/lib/legal/markdown.ts";
import { DOCUMENTS_LEGAUX } from "../src/lib/legal/documents.ts";

const ICI = dirname(fileURLToPath(import.meta.url));
const DIST = join(ICI, "dist");

const echapper = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** « *texte* » en italique terracotta, « \n » en retour à la ligne ; tout le reste échappé. */
const titre = (s) =>
  echapper(s)
    .replace(/ ([?!:;])/g, "&nbsp;$1") // typographie française : jamais un « ? » seul en début de ligne
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\n/g, "<br>");

const LOGO = (claire) => `<img class="logo" src="/medias/${claire ? "capsela-logo-claire.png" : "capsela-logo.png"}" alt="Capsela" width="150" height="40">`;

const BADGE_GOOGLE = (t) => `<a class="badge badge-plein" href="${LIEN_GOOGLE_PLAY}" rel="noopener">
  <svg width="22" height="24" viewBox="0 0 24 26" aria-hidden="true"><path fill="currentColor" d="M1.2.6 13.6 13 1.2 25.4A1.6 1.6 0 0 1 .5 24V2c0-.6.3-1.1.7-1.4Zm13.6 13.6 3.1 3.1-13.4 7.7 10.3-10.8Zm4.6-4.1 3.6 2c.9.5.9 1.8 0 2.3l-3.7 2.1-3.4-3.5 3.5-2.9ZM4.5 1l13.4 7.7-3.1 3.1L4.5 1Z"/></svg>
  <span>${echapper(t.hero.googlePlay)}</span></a>`;
const BADGE_APPLE = (t) => `<span class="badge badge-filet" aria-disabled="true">
  <svg width="20" height="24" viewBox="0 0 20 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.7c0-2.7 2.2-4 2.3-4.1a5 5 0 0 0-3.9-2.1c-1.7-.2-3.2 1-4.1 1-.9 0-2.2-1-3.6-.9A5.3 5.3 0 0 0 2.6 9.3c-1.9 3.3-.5 8.2 1.4 10.9.9 1.3 2 2.8 3.4 2.8 1.4-.1 1.9-.9 3.6-.9s2.1.9 3.6.9c1.5 0 2.4-1.3 3.3-2.7a11 11 0 0 0 1.5-3.1 4.8 4.8 0 0 1-3-4.5ZM13.7 4.6A4.8 4.8 0 0 0 14.8 1a5 5 0 0 0-3.2 1.7 4.6 4.6 0 0 0-1.2 3.4 4.1 4.1 0 0 0 3.3-1.5Z"/></svg>
  <span>${echapper(t.hero.appStore)}</span></span>`;

function entete(t) {
  return `<header class="entete"><div class="entete-pilule">
  <a href="${t.langue === "fr" ? "/" : "/en/"}" class="entete-logo">${LOGO(false)}</a>
  <nav aria-label="${t.langue === "fr" ? "Navigation principale" : "Main navigation"}">
    <a class="lien-nav" href="#fonctionnalites">${echapper(t.nav.fonctionnalites)}</a>
    <a class="lien-nav" href="#premium">${echapper(t.nav.premium)}</a>
    <a class="lien-nav" href="#faq">${echapper(t.nav.faq)}</a>
    <a class="langue" href="${t.autreLangue.lien}" hreflang="${t.langue === "fr" ? "en" : "fr"}">${t.autreLangue.libelle}</a>
    <a class="bouton-pilule" href="${LIEN_GOOGLE_PLAY}" rel="noopener">${echapper(t.nav.telecharger)}<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></a>
  </nav>
</div></header>`;
}

/* Les icônes des listes de fonctions : un trait, la couleur du texte (aucun emoji, règle du design system). */
const ICONES = {
  photo: '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  loupe: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
  ticket: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  journal: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 9h6M9 13h6M9 17h3"/>',
  meteo: '<path d="M7 15a4.5 4.5 0 1 1 .9-8.9A5.5 5.5 0 0 1 18.5 8 3.5 3.5 0 0 1 18 15H7z"/><path d="M9 18l-1 2M13 18l-1 2M17 18l-1 2"/>',
  occasion: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="m10 15 1.5 1.5L15 13"/>',
  autre: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>',
  varie: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
  calendrier: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  cloche: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  liste: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="5" cy="6" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="5" cy="18" r="1"/>',
  valise: '<rect x="4" y="7" width="16" height="13" rx="2"/><path d="M9 7V4h6v3M9 11v5M15 11v5"/>',
  boussole: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
};
const icone = (nom) => `<svg class="icone" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[nom] ?? ""}</svg>`;

const telephone = (src, alt, classe = "") => `<div class="telephone ${classe}"><img src="/medias/${src}" alt="${echapper(alt)}" loading="lazy" width="600" height="1300"></div>`;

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

function accueil(t) {
  const sections = t.sections
    .map(
      (sec) => `<section class="section-num" id="${sec.id}" data-ronde>
    <div class="section-tete">
      <p class="numero">${echapper(sec.numero)}</p>
      <h2 class="titre">${titre(sec.titre)}</h2>
      <p class="texte">${echapper(sec.texte)}</p>
    </div>
    <div class="section-corps">
      <ul class="points" role="list">
        ${sec.points
          .map(
            (p, i) => `<li><button type="button" class="point${i === 0 ? " actif" : ""}" ${sec.photo ? "" : `data-ecran="${p.ecran ?? sec.ecran}"`} aria-pressed="${i === 0}">${icone(p.icone)}<span><strong>${echapper(p.titre)}</strong><span>${echapper(p.texte)}</span></span></button></li>`
          )
          .join("\n        ")}
      </ul>
      ${sec.photo ? `<img class="section-photo" src="/medias/${sec.photo}" alt="${echapper(sec.photoAlt)}" loading="lazy" width="900" height="1350">` : telephone(sec.points[0].ecran ?? sec.ecran, sec.ecranAlt)}
    </div>
  </section>`
    )
    .join("\n  ");
  const corps = `${entete(t)}
<main>
  <section class="hero">
    <div class="hero-texte">
      <h1 class="titre titre-hero">${titre(t.hero.titre)}</h1>
      <p class="texte">${echapper(t.hero.texte)}</p>
      <div class="badges">${BADGE_GOOGLE(t)}${BADGE_APPLE(t)}</div>
    </div>
    <div class="hero-trio" aria-hidden="false">
      <div class="etapes">${t.hero.etapes.map((e, i) => `<span class="etape">${echapper(e)}</span>${i < 2 ? '<svg class="fleche" width="40" height="16" viewBox="0 0 40 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M2 10c10-8 24-8 34-2M30 3l6 5-7 3"/></svg>' : ""}`).join("")}</div>
      <div class="trio">
        <div class="trio-pieces" role="img" aria-label="${echapper(t.hero.alts.pieces)}">
          ${PIECES_EN_VRAC.map((p, i) => `<img class="pc pc-${i}" src="/medias/${p}" alt="">`).join("")}
        </div>
        <div class="trio-carte" role="img" aria-label="${echapper(t.hero.alts.ecran)}">
          <p class="trio-sur">${echapper(t.hero.carte.sur)}</p>
          <p class="trio-meteo">${echapper(t.hero.carte.meteo)}</p>
          <div class="trio-tenue">${PIECES_TENUE.map((p, i) => `<img class="tn tn-${i}" src="/medias/${p}" alt="">`).join("")}</div>
        </div>
        <img class="trio-personne" src="/medias/lui-rue.webp" alt="${echapper(t.hero.alts.personne)}" width="900" height="1350">
      </div>
    </div>
  </section>

  <section class="accroche">
    <p class="numero">— ${echapper(t.accroche.sur)} —</p>
    <h2 class="titre">${titre(t.accroche.titre)}</h2>
  </section>

  <div id="fonctionnalites">
  ${sections}
  </div>

  <section class="perso">
    <div class="section-tete">
      <p class="numero">${echapper(t.perso.sur)}</p>
      <h2 class="titre">${titre(t.perso.titre)}</h2>
      <p class="texte">${echapper(t.perso.texte)}</p>
    </div>
    ${telephone(t.perso.ecran, t.perso.ecranAlt)}
  </section>

  <section class="film">
    <div class="section-tete">
      <p class="numero">${echapper(t.film.sur)}</p>
      <h2 class="titre">${titre(t.film.titre)}</h2>
    </div>
    <div class="film-cadre"><video src="/medias/film.mp4" poster="/medias/film-affiche.webp" muted loop playsinline controls preload="none" aria-label="${echapper(t.film.aria)}"></video></div>
  </section>

  <section id="premium" class="premium">
    <p class="numero">${echapper(t.premium.sur)}</p>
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
    <div class="badges">${BADGE_GOOGLE(t)}${BADGE_APPLE(t)}</div>
  </section>
</main>
${pied(t)}
<script src="/site.js" defer></script>`;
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
