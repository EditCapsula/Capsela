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
 * titres d'écran à point final, ses planches composées par le moteur de l'app, ses boutons en capitales espacées, ses cartes
 * d'occasions. La refonte du même jour (brief « Refonte UX/UI ») suit l'ordre : accueil, capsule, dressing, tenue du jour, agenda,
 * valise, occasions, style, personnalisation, film, Premium, FAQ, dernier appel.
 *
 * L'ONGLET FEMME / HOMME : chaque partie qui change selon le genre est écrite deux fois, marquée data-pour ; site.js et styles.css
 * n'en montrent qu'une (femme par défaut, sans script).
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
const DIST = join(ICI, "dist");
const GENRES = ["femme", "homme"];

/** Les planches de l'accueil, composées par le moteur de l'app (scripts/planche-site.audit.ts) : le site ne fait que les poser. */
const PLANCHE = JSON.parse(readFileSync(join(ICI, "planche-accueil.json"), "utf8"));

const echapper = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** « *texte* » en italique terracotta, « \n » en retour à la ligne ; tout le reste échappé. */
const titre = (s) =>
  echapper(s)
    .replace(/ ([?!:;])/g, "&nbsp;$1") // typographie française : jamais un « ? » seul en début de ligne
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\n/g, "<br>");

/** Une partie écrite pour chaque genre : le premier élément de chaque rendu reçoit data-pour. */
const parGenre = (rendu) => GENRES.map((g) => rendu(g).replace(/^\s*<(\w+)/, `<$1 data-pour="${g}"`)).join("\n");

const LOGO = (claire) => `<img class="logo" src="/medias/${claire ? "capsela-logo-claire.png" : "capsela-logo.png"}" alt="Capsela" width="150" height="40">`;

const planche = (genre) =>
  `<div class="planche" style="aspect-ratio: 100 / ${PLANCHE[genre].hauteur}">${PLANCHE[genre].pieces
    .map(
      (p) =>
        `<img class="pl" src="/medias/${p.fichier}" alt="" style="left:${p.x.toFixed(2)}%;top:${((p.y / PLANCHE[genre].hauteur) * 100).toFixed(2)}%;width:${p.l.toFixed(2)}%;aspect-ratio:${p.l.toFixed(2)} / ${p.h.toFixed(2)};z-index:${p.z};transform:translate(-50%,-50%)${p.angle ? ` rotate(${p.angle}deg)` : ""}">`
    )
    .join("")}</div>`;

const telephone = (src, alt) => `<div class="telephone"><img src="/medias/${src}" alt="${echapper(alt)}" loading="lazy" width="600" height="1300"></div>`;
const boutonGooglePlay = (libelle, classe = "") => `<a class="bouton bouton-plein ${classe}" href="${LIEN_GOOGLE_PLAY}" rel="noopener">${echapper(libelle)}</a>`;

function entete(t, avecGenre = false) {
  const n = t.nav;
  const ancres = [
    ["capsule", n.capsule],
    ["dressing", n.dressing],
    ["tenue", n.tenue],
    ["agenda", n.agenda],
    ["valise", n.valise],
  ];
  const accueil = t.langue === "fr" ? "/" : "/en/";
  // Les ancres ne valent que sur l'accueil ; ailleurs (pages légales) elles y ramènent.
  const href = (id) => (avecGenre ? `#${id}` : `${accueil}#${id}`);
  return `<header class="entete">
  <nav class="entete-liens" aria-label="${t.langue === "fr" ? "Sections" : "Sections"}">
    ${ancres.map(([id, l]) => `<a href="${href(id)}">${echapper(l)}</a>`).join("")}
  </nav>
  <a href="${accueil}" class="entete-logo">${LOGO(false)}</a>
  <div class="entete-actions">
    <a class="lien-premium" href="${href("premium")}">${echapper(n.premium)}</a>
    <a class="langue" href="${t.autreLangue.lien}" hreflang="${t.langue === "fr" ? "en" : "fr"}" aria-label="${echapper(t.autreLangue.aria)}">${t.autreLangue.libelle}</a>
    ${boutonGooglePlay(n.telecharger, "bouton-petit")}
    <details class="menu-mobile">
      <summary aria-label="${echapper(n.menu)}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></summary>
      <nav aria-label="${echapper(n.menu)}">
        ${[...ancres, ["premium", n.premium]].map(([id, l]) => `<a href="${href(id)}">${echapper(l)}</a>`).join("")}
      </nav>
    </details>
  </div>
  ${avecGenre ? `<div class="onglets-genre" role="group" aria-label="${echapper(t.genre.aria)}">${GENRES.map((g) => `<button type="button" data-genre-choix="${g}" aria-pressed="${g === "femme"}">${echapper(t.genre[g])}</button>`).join("")}</div>` : ""}
</header>`;
}

function pied(t) {
  return `<footer class="pied">
  <div class="pied-haut">${LOGO(true)}<a href="mailto:${EMAIL_CONTACT}">${echapper(t.pied.contact)}</a></div>
  <div class="pied-legal"><span>${echapper(t.pied.legal)}</span>
    ${t.pied.liens.map((l) => `<a href="/legal/${l.slug}.html">${echapper(l.libelle)}</a>`).join("\n    ")}
  </div>
  <div class="pied-droits">${echapper(t.pied.droits)}</div>
</footer>`;
}

function document(t, corps, { titrePage, description, chemin, alternatives }) {
  return `<!doctype html>
<html lang="${t.langue}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${echapper(titrePage)}</title>
<meta name="description" content="${echapper(description)}">
<link rel="canonical" href="${chemin}">
${alternatives ? `<link rel="alternate" hreflang="fr" href="/"><link rel="alternate" hreflang="en" href="/en/"><link rel="alternate" hreflang="x-default" href="/">` : ""}
<meta property="og:type" content="website">
<meta property="og:title" content="${echapper(titrePage)}">
<meta property="og:description" content="${echapper(description)}">
<meta property="og:image" content="/medias/film-affiche-femme.webp">
<meta property="og:locale" content="${t.langue === "fr" ? "fr_FR" : "en_GB"}">
<meta name="theme-color" content="#f3eee5">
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

/** Un carrousel horizontal (occasions, styles) : focalisable au clavier, nommé, et une invitation à faire défiler sur téléphone. */
const carrousel = (t, classe, aria, items) => `<div class="carrousel">
      <ul class="${classe}" tabindex="0" role="list" aria-label="${echapper(aria)}">
        ${items.join("\n        ")}
      </ul>
      <p class="defiler" aria-hidden="true">${echapper(t.defiler)}<svg width="18" height="10" viewBox="0 0 18 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M1 5h15M12 1l4 4-4 4"/></svg></p>
    </div>`;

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
      ${c.points?.length ? `<ul class="tirets">${c.points.map((p) => `<li>${echapper(p)}</li>`).join("")}</ul>` : ""}
    </div>
  </section>`;
}

/** La capsule : la sélection que Capsela propose — des pièces une à une, et la vraie capture de l'écran Ma capsule. */
function capsule(t) {
  const c = t.capsule;
  const piece = (p) => `<li class="piece-capsule">
          <div class="piece-visuel"><img src="/medias/${p.fichier}" alt="" loading="lazy" width="420" height="520"></div>
          <span class="piece-nom">${echapper(p.nom)}</span>
          ${p.lien ? `<a class="piece-lien" href="${echapper(p.lien)}" rel="sponsored noopener" target="_blank">${echapper(c.voirPiece)}</a><span class="piece-partenaire">${echapper(c.lienPartenaire)}</span>` : ""}
        </li>`;
  return `<section class="capsule" id="capsule">
    <div class="capsule-tete">
      <p class="sur">${echapper(c.sur)}</p>
      <h2 class="titre">${titre(c.titre)}</h2>
      ${parGenre((g) => `<p class="texte">${echapper(c.texte[g])}</p>`)}
      <p class="texte capsule-complement">${echapper(c.complement)}</p>
    </div>
    <div class="capsule-corps">
      ${parGenre((g) => `<ul class="capsule-pieces" role="list">
        ${c.pieces[g].map(piece).join("\n        ")}
      </ul>`)}
      ${parGenre((g) => `<div class="capsule-ecran">${telephone(c.ecran[g], c.ecranAlt)}</div>`)}
    </div>
    <div class="capsule-pied">
      <p class="capsule-shopping">${echapper(c.shopping)}</p>
      ${boutonGooglePlay(c.cta)}
    </div>
  </section>`;
}

/** Tes couleurs, ta colorimétrie, ta silhouette (ou tes coupes) : les réglages du profil que le moteur lit. */
const PASTILLES = ["#E7DCC8", "#C08A5E", "#9A5B34", "#5A4436", "#A66950", "#C08A85", "#6E3B3A", "#3A4152", "#6E7358", "#9AA389"];
const SAISONS = ["printemps", "ete", "automne", "hiver"];
const SILHOUETTES = ["sablier", "poire", "pomme", "rectangle", "triangle-inverse"];
const COUPES_HOMME = ["ajustees", "droites", "amples"];
function personnalisation(t) {
  const p = t.perso;
  const carte = (titreCarte, texte, visuel) => `<article class="perso-carte">
      <div class="perso-visuel">${visuel}</div>
      <h3>${echapper(titreCarte)}</h3>
      <p>${echapper(texte)}</p>
    </article>`;
  return `<section class="perso" id="perso">
    <div class="centre">
      <p class="sur">${echapper(p.sur)}</p>
      ${parGenre((g) => `<h2 class="titre">${titre(p.titre[g])}</h2>`)}
      ${parGenre((g) => `<p class="texte texte-centre">${echapper(p.texte[g])}</p>`)}
    </div>
    <div class="perso-cartes">
      ${carte(p.couleurs.titre, p.couleurs.texte, `<div class="pastilles">${PASTILLES.map((h) => `<span style="background:${h}"></span>`).join("")}</div>`)}
      ${carte(p.colorimetrie.titre, p.colorimetrie.texte, `<div class="saisons">${SAISONS.map((sn, i) => `<figure><img src="/medias/palette-${sn}.webp" alt="" loading="lazy" width="360" height="480"><figcaption>${echapper(p.colorimetrie.saisons[i])}</figcaption></figure>`).join("")}</div>`)}
      ${parGenre((g) =>
        g === "femme"
          ? carte(p.silhouette.femme.titre, p.silhouette.femme.texte, `<div class="silhouettes">${SILHOUETTES.map((n) => `<img src="/medias/silhouette-${n}.webp" alt="" loading="lazy" width="260" height="400">`).join("")}</div>`)
          : carte(p.silhouette.homme.titre, p.silhouette.homme.texte, `<div class="saisons">${COUPES_HOMME.map((n, i) => `<figure><img src="/medias/coupe-homme-${n}.webp" alt="" loading="lazy" width="300" height="400"><figcaption>${echapper(p.silhouette.homme.coupes[i])}</figcaption></figure>`).join("")}</div>`)
      )}
    </div>
  </section>`;
}

function premium(t) {
  const p = t.premium;
  return `<section id="premium" class="premium">
    <p class="sur">${echapper(p.sur)}</p>
    <h2 class="titre">${titre(p.titre)}</h2>
    <p class="texte texte-centre">${echapper(p.texte)}</p>
    <div class="offres">
      <article class="offre offre-gratuite">
        <h3>${echapper(p.gratuit.titre)}</h3>
        <ul class="tirets">${p.gratuit.points.map((x) => `<li>${echapper(x)}</li>`).join("")}</ul>
      </article>
      <article class="offre offre-premium">
        <h3>${titre(`Capsela *${p.premium.titre}*`)}</h3>
        <ul class="tirets">${p.premium.points.map((x) => `<li>${echapper(x)}</li>`).join("")}</ul>
        <div class="prix-cartes">
          ${p.formules.map((f) => `<div class="prix-carte"><span class="prix-nom">${echapper(f.nom)}</span><span class="prix-montant">${echapper(f.prix)}</span><span class="prix-periode">${echapper(f.periode)}</span><span class="prix-note">${echapper(f.note)}</span></div>`).join("")}
        </div>
      </article>
    </div>
    <p class="prix-paiement">${echapper(p.paiement)}</p>
    ${boutonGooglePlay(t.hero.googlePlay)}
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
      <div class="boutons">
        ${boutonGooglePlay(t.hero.googlePlay)}
        <a class="lien-fleche" href="#capsule">${echapper(t.hero.decouvrir)}<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg></a>
      </div>
      <p class="statut-iphone">${echapper(t.hero.iphone)}</p>
    </div>
    ${parGenre((g) => `<figure class="hero-carte" role="img" aria-label="${echapper(t.hero.cartes[g].alt)}">
      <p class="hero-carte-sur">${echapper(t.hero.cartes[g].sur)}</p>
      <p class="hero-carte-titre">${titre(t.hero.cartes[g].titre)}</p>
      ${planche(g)}
    </figure>`)}
  </section>

  ${capsule(t)}

  ${t.chapitres.map(chapitre).join("\n  ")}

  <div class="cta-intermediaire">${boutonGooglePlay(t.ctaFonctions)}</div>

  <section class="occasions">
    <div class="centre">
      <p class="sur">${echapper(t.occasions.sur)}</p>
      <h2 class="titre">${titre(t.occasions.titre)}</h2>
    </div>
    ${carrousel(
      t,
      "occasions-liste",
      t.occasions.aria,
      t.occasions.liste.map(([cle, libelle]) => `<li><img src="/medias/occasion-${cle}.webp" alt="" loading="lazy" width="480" height="640"><span>${echapper(libelle)}</span></li>`)
    )}
  </section>

  ${chapitre({ ...t.style, id: "style", points: [] }, 1)}

  <section class="styles">
    ${parGenre((g) => `<div class="styles-genre">
      <h2 class="titre centre">${titre(t.style.galerie[g].titre)}</h2>
      ${carrousel(
        t,
        "styles-liste",
        t.style.galerie.aria,
        t.style.galerie[g].liste.map(([slug, nom, desc]) => `<li><img src="/medias/style-${g}-${slug}.webp" alt="${echapper(`${nom} : ${desc}`)}" loading="lazy" width="480" height="640"><strong>${echapper(nom)}</strong><span>${echapper(desc)}</span></li>`)
      )}
    </div>`)}
  </section>

  ${personnalisation(t)}

  <section class="film">
    <div class="centre">
      <p class="sur">${echapper(t.film.sur)}</p>
      <h2 class="titre">${titre(t.film.titre)}</h2>
    </div>
    ${parGenre((g) => `<div class="film-cadre"><video src="/medias/film.mp4" poster="/medias/film-affiche-${g}.webp" muted loop playsinline controls preload="none" aria-label="${echapper(t.film.aria)}"></video></div>`)}
  </section>

  ${premium(t)}

  <section id="faq" class="faq">
    <h2 class="titre">${titre(t.faq.titre)}</h2>
    ${t.faq.questions.map((q) => `<details><summary>${echapper(q.q)}</summary><p>${echapper(q.r)}</p></details>`).join("\n    ")}
  </section>

  <section class="final">
    <h2 class="titre">${titre(t.final.titre)}</h2>
    <div class="boutons boutons-centre">${boutonGooglePlay(t.hero.googlePlay)}</div>
    <p class="statut-iphone">${echapper(t.hero.iphone)}</p>
  </section>
</main>
${pied(t)}`;
  return document(t, corps, { titrePage: t.titrePage, description: t.description, chemin: t.langue === "fr" ? "/" : "/en/", alternatives: true });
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
  return document(t, corps, { titrePage: `${doc.titre} — Capsela`, description: doc.sousTitre, chemin: `/legal/${doc.slug}.html`, alternatives: false });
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
