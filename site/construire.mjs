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
 * LE LANCEMENT (09/12/2026, briefs « Optimiser le site vitrine » et « Retravailler les visuels ») : l'accueil part de la tenue du
 * jour, puis suit quatre questions (tenue du jour ; dressing, veste camel et capsule ; style et personnalisation ; agenda et valise),
 * avant Premium, la FAQ et le dernier appel. Une page « Pour les marques » par langue (/marques/, /en/brands/).
 *
 * L'ONGLET FEMME / HOMME : chaque partie qui change selon le genre est écrite deux fois, marquée data-pour ; site.js et styles.css
 * n'en montrent qu'une (femme par défaut, sans script). Le sélecteur est posé près des exemples qu'il change (hero, style), plus dans
 * l'en-tête : celui-ci reste bas sur téléphone, et la tenue apparaît dès le premier écran.
 *
 * L'application n'est pas concernée : ce dossier n'est ni importé par l'app ni construit par `npm run build`.
 * Mise en ligne : un second projet Vercel dont le dossier racine est `site` (cf. site/README.md).
 */
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { EMAIL_CONTACT, LIEN_GOOGLE_PLAY, TEXTES } from "./textes.mjs";
import { lireMarkdown } from "../src/lib/legal/markdown.ts";
import { DOCUMENTS_LEGAUX } from "../src/lib/legal/documents.ts";
/**
 * LA MESURE D'AUDIENCE DU SITE (09/12/2026, demandé : « intègre Google Analytics », puis « il faudrait que les stats soient séparées de
 * l'application »). Le site a SA propriété Google Analytics, distincte de celle de l'app (mesureAudience.ts) : son ID se pose ici, ou
 * dans la variable GA_ID du projet Vercel du site. Tant qu'il est vide, aucune mesure, aucun bandeau, aucun lien « Gérer les cookies ».
 * Avec un ID, rien n'est chargé sans accord : site.js lit le choix du bandeau, et ne pose gtag qu'après « Accepter ».
 */
// La propriété « Capsela — site vitrine » (flux Web capsela.app), créée par la propriétaire le 09/12/2026.
const ID_MESURE_SITE = "G-T12Q1WCNN9";
const ID_MESURE = process.env.GA_ID || ID_MESURE_SITE;

const ICI = dirname(fileURLToPath(import.meta.url));

/**
 * L'ADRESSE DU SITE (11/12/2026, brief « site vitrine », 5) : le site est publié sur https://www.capsela.app. Canoniques, variantes
 * linguistiques, image de partage et sitemap s'écrivent en URL absolues sur cette adresse (SITE_URL la remplace pour un essai).
 */
const SITE = (process.env.SITE_URL || "https://www.capsela.app").replace(/\/$/, "");
const absolue = (chemin) => `${SITE}${chemin}`;
/**
 * LA DEMANDE D'UNE MARQUE (11/12/2026, brief « site vitrine », 4) : le formulaire est envoyé à la fonction Supabase demande-marque
 * (supabase/functions/demande-marque), qui l'enregistre et confirme. DEMANDE_MARQUE_URL la remplace (essai, autre projet).
 */
const ENVOI_MARQUE = process.env.DEMANDE_MARQUE_URL || "https://tkrbzrazejrxavtfspll.supabase.co/functions/v1/demande-marque";

/**
 * L'EMPREINTE DES FICHIERS (09/12/2026, signalé : « Voir les pièces » sans effet sur le téléphone de la propriétaire, le navigateur
 * gardant l'ancien site.js en cache). Chaque page appelle styles.css et site.js avec l'empreinte de leur contenu : une nouvelle version
 * est toujours rechargée, l'ancienne reste en cache tant que rien ne change.
 */
const empreinte = (fichier) => createHash("sha256").update(readFileSync(join(ICI, fichier))).digest("hex").slice(0, 10);
const VERSION_CSS = empreinte("styles.css");
const VERSION_JS = empreinte("site.js");
const DIST = join(ICI, "dist");
const GENRES = ["femme", "homme"];

/** Les planches de l'accueil, composées par le moteur de l'app (scripts/planche-site.audit.ts) : le site ne fait que les poser. */
const PLANCHE = JSON.parse(readFileSync(join(ICI, "planche-accueil.json"), "utf8"));

// Les guillemets français tiennent à leur mot (espace insécable, 11/12/2026) : jamais un « seul en fin de ligne.
const echapper = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/« /g, "«\u00a0").replace(/ »/g, "\u00a0»");
/** « *texte* » en italique terracotta, « \n » en retour à la ligne ; tout le reste échappé. */
const titre = (s) =>
  echapper(s)
    .replace(/ ([?!:;])/g, "&nbsp;$1") // typographie française : jamais un « ? » seul en début de ligne
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\n/g, "<br>");

/** Une partie écrite pour chaque genre : le premier élément de chaque rendu reçoit data-pour. */
const parGenre = (rendu) => GENRES.map((g) => rendu(g).replace(/^\s*<(\w+)/, `<$1 data-pour="${g}"`)).join("\n");

const LOGO = (claire) => `<img class="logo" src="/medias/${claire ? "capsela-logo-claire.png" : "capsela-logo.png"}" alt="Capsela" width="150" height="40">`;

/**
 * Une planche composée par le moteur de l'app (planche-accueil.json). `etiquettes` : des légendes en HTML posées sous une pièce
 * (fichier → { texte, classe }), nettes à toutes les tailles ; `alt` : la planche se lit alors comme une seule image.
 */
const planche = (cle, { etiquettes = {}, alt = null, classe = "" } = {}) => {
  const pl = PLANCHE[cle];
  const pieces = pl.pieces
    .map((p) => {
      const style = `left:${p.x.toFixed(2)}%;top:${((p.y / pl.hauteur) * 100).toFixed(2)}%;width:${p.l.toFixed(2)}%;aspect-ratio:${p.l.toFixed(2)} / ${p.h.toFixed(2)};z-index:${p.z};transform:translate(-50%,-50%)${p.angle ? ` rotate(${p.angle}deg)` : ""}`;
      return `<img class="pl" src="/medias/${p.fichier}" alt="" style="${style}">`;
    })
    .join("");
  const legendes = Object.entries(etiquettes)
    .map(([fichier, e]) => {
      const p = pl.pieces.find((x) => x.fichier === fichier);
      if (!p) return "";
      const bas = Math.min(((p.y + p.h / 2) / pl.hauteur) * 100, 96);
      return `<span class="etiquette ${e.classe}" style="left:${p.x.toFixed(2)}%;top:${bas.toFixed(2)}%">${echapper(e.texte)}</span>`;
    })
    .join("");
  const role = alt ? ` role="img" aria-label="${echapper(alt)}"` : ` aria-hidden="true"`;
  return `<div class="planche ${classe}"${role} style="aspect-ratio: 100 / ${pl.hauteur}; --h: ${pl.hauteur}">${pieces}${legendes}</div>`;
};

/**
 * LA PIÈCE PARTENAIRE DANS UNE TENUE (09/12/2026, brief visuels, 3) : deux groupes lisibles d'un coup d'œil — le pull et le pantalon du
 * dressing, les bottines partenaires dans leur cadre —, chacun légendé en HTML sous les pièces, sans rien poser dessus. Les mêmes pièces
 * détourées que la tenue de la veste camel ; le même visuel sur l'accueil et sur la page des marques.
 */
const compoPartenaire = ({ alt, dressing, partenaire }) => `<div class="compo-partenaire" role="img" aria-label="${echapper(alt)}">
        <div class="compo-groupe compo-dressing">
          <div class="compo-pieces"><img class="compo-pull" src="/medias/cf-pull.webp" alt="" loading="lazy" width="520" height="766"><img class="compo-pantalon" src="/medias/cf-pantalon.webp" alt="" loading="lazy" width="356" height="800"></div>
          <span class="compo-legende">${echapper(dressing)}</span>
        </div>
        <div class="compo-groupe compo-piece-partenaire">
          <div class="compo-cadre"><img src="/medias/cf-bottines.webp" alt="" loading="lazy" width="620" height="672"></div>
          <span class="compo-legende compo-legende-partenaire">✦ ${echapper(partenaire)}</span>
        </div>
      </div>`;

/**
 * LES APPELS À COMMENCER (11/12/2026, brief « site vitrine », 1) : l'app web (« Commencer » y crée un compte) et Google Play, posés
 * tous les deux ; le script de l'en-tête (document, PLATEFORME) marque <html data-plateforme>, et styles.css choisit :
 *   · iPhone et iPad : « Commencer » (l’app web) en bouton principal, la mention de la version iPhone à venir en texte ;
 *   · Android : Google Play d'abord, l'accès web en lien secondaire ;
 *   · ordinateur, ou plateforme indéterminée (et sans script) : les deux destinations, chacune nommée.
 * `sombre` : posé sur le prune (premier écran) — boutons ivoire.
 */
const appels = (t, { classe = "", sombre = false, iphone = true } = {}) => `<div class="appels${sombre ? " appels-sombre" : ""} ${classe}">
        <div class="boutons appels-boutons">
          <a class="bouton bouton-plein appel-web" href="${APP_WEB}" data-appel="web">${echapper(t.hero.web)}</a>
          <a class="bouton appel-store" href="${LIEN_GOOGLE_PLAY}" rel="noopener">${echapper(t.hero.googlePlay)} ↗</a>
          <a class="lien-fleche appel-web-lien" href="${APP_WEB}" data-appel="web">${echapper(t.hero.webLien)}${FLECHE}</a>
        </div>
        ${iphone ? `<p class="appel-iphone">${echapper(t.hero.iphone)}</p>` : ""}
      </div>`;

const telephone = (src, alt) => `<div class="telephone"><img src="/medias/${src}" alt="${echapper(alt)}" loading="lazy" width="600" height="1300"></div>`;
const FLECHE_BAS = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>`;
const FLECHE = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
const EXTERNE = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg>`;

const accueilDe = (t) => (t.langue === "fr" ? "/" : "/en/");

/** Le sélecteur Femme / Homme, posé près des exemples qu'il change. */
const ongletsGenre = (t) =>
  `<div class="onglets-genre" role="group" aria-label="${echapper(t.genre.aria)}">${GENRES.map((g) => `<button type="button" data-genre-choix="${g}" aria-pressed="${g === "femme"}">${echapper(t.genre[g])}</button>`).join("")}</div>`;

/**
 * L'en-tête : le logo au centre, comme l'app. Le bouton « Télécharger » n'y apparaît qu'une fois le bouton du premier écran dépassé
 * (site.js) — jamais deux boutons de téléchargement l'un sur l'autre. « Pour les marques » : un clic, depuis l'en-tête ou le menu.
 */
/**
 * L'APP WEB (09/12/2026, demandé : « un lien discret pour se connecter à l'application pour les utilisateurs qui n'ont pas téléchargé
 * l'application ») : depuis la bascule du domaine, l'app web est à app.capsela.app. Discret : un lien texte, dans l'en-tête, le menu
 * et le pied de page, jamais un second bouton à côté de « Télécharger ».
 */
const APP_WEB = "https://app.capsela.app";
const lienConnexion = (t, classe) => `<a class="${classe}" href="${APP_WEB}" aria-label="${echapper(t.nav.connexionAria)}">${echapper(t.nav.connexion)}</a>`;

function entete(t, { surAccueil = false, autreLangue = t.autreLangue.lien, surMarques = false } = {}) {
  const n = t.nav;
  // La navigation courte (09/12/2026, maquette validée par la propriétaire) : le dressing et le style ; les marques à droite.
  const ancres = [
    ["dressing", n.dressing],
    ["style", n.style],
  ];
  const href = (id) => (surAccueil ? `#${id}` : `${accueilDe(t)}#${id}`);
  return `<header class="entete${surAccueil ? " entete-accueil" : ""}">
  <nav class="entete-liens" aria-label="Sections">
    ${ancres.map(([id, l]) => `<a href="${href(id)}">${echapper(l)}</a>`).join("")}
  </nav>
  <a href="${accueilDe(t)}" class="entete-logo">${LOGO(false)}</a>
  <div class="entete-actions">
    <a class="lien-marques" href="${t.marques.chemin}">${echapper(n.marques)} ↗</a>
    ${lienConnexion(t, "lien-connexion")}
    <a class="langue" href="${autreLangue}" hreflang="${t.langue === "fr" ? "en" : "fr"}" aria-label="${echapper(t.autreLangue.aria)}">${t.autreLangue.libelle}</a>
    ${
      // Sur la page des marques (11/12/2026) : « Proposer ma marque », vers le formulaire. Ailleurs : les appels par plateforme.
      surMarques
        ? `<a class="bouton bouton-plein bouton-petit entete-proposer" href="#contact">${echapper(n.proposer)}</a>`
        : `<span class="entete-telecharger"><a class="bouton bouton-plein bouton-petit appel-web" href="${APP_WEB}" data-appel="web">${echapper(n.commencer)}</a><a class="bouton bouton-petit appel-store" href="${LIEN_GOOGLE_PLAY}" rel="noopener">${echapper(n.googlePlay)} ↗</a></span>`
    }
    <details class="menu-mobile">
      <summary aria-label="${echapper(n.menu)}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></summary>
      <nav aria-label="${echapper(n.menu)}">
        ${ancres.map(([id, l]) => `<a href="${href(id)}">${echapper(l)}</a>`).join("")}
        <a class="menu-marques" href="${t.marques.chemin}">${echapper(n.marques)}</a>
        ${lienConnexion(t, "menu-connexion")}
      </nav>
    </details>
  </div>
</header>`;
}

/** Le bandeau de consentement (le même que celui de l'app, CookieBanner.tsx) : caché sans script, et tant qu'un choix existe. */
const bandeauConsentement = (t) => {
  const c = t.consentement;
  return `<div class="bandeau-consentement" role="region" aria-label="${echapper(c.titre)}" hidden>
  <p class="bandeau-titre">${echapper(c.titre)}</p>
  <p class="bandeau-texte">${echapper(c.texte)} <a href="/legal/cookies">${echapper(c.enSavoirPlus)}</a></p>
  <div class="bandeau-boutons"><button type="button" class="bandeau-refuser" data-consentement="refuse">${echapper(c.refuser)}</button><button type="button" class="bandeau-accepter" data-consentement="accepte">${echapper(c.accepter)}</button></div>
</div>`;
};

function pied(t) {
  return `<footer class="pied">
  <div class="pied-haut">${LOGO(true)}<div class="pied-contact">${lienConnexion(t, "pied-connexion")}<a href="${t.marques.chemin}">${echapper(t.pied.marques)}</a><a href="mailto:${EMAIL_CONTACT}">${echapper(t.pied.contact)}</a></div></div>
  <div class="pied-legal"><span>${echapper(t.pied.legal)}</span>
    ${t.pied.liens.map((l) => `<a href="/legal/${l.slug}">${echapper(l.libelle)}</a>`).join("\n    ")}
  </div>
  <div class="pied-droits">${echapper(t.pied.droits)}${ID_MESURE ? ` · <button type="button" class="pied-cookies" data-consentement-ouvrir>${echapper(t.consentement.gerer)}</button>` : ""}</div>
</footer>`;
}

/**
 * LA PLATEFORME DU VISITEUR (11/12/2026), posée avant le premier affichage (script en ligne, pas de bascule visible) : « ios » (iPhone,
 * iPad, iPad qui se présente comme un Mac), « android », « ordinateur », sinon « inconnu ». styles.css choisit les appels selon elle.
 */
const PLATEFORME = `(function(){var u=navigator.userAgent||"",p="ordinateur";if(/iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1))p="ios";else if(/Android/i.test(u))p="android";else if(/Mobi|Tablet|Silk|KAIOS/i.test(u))p="inconnu";document.documentElement.setAttribute("data-plateforme",p)})()`;

/** `alternatives` : { fr, en } — les deux versions d'une même page (hreflang). */
function document(t, corps, { titrePage, description, chemin, alternatives = null }) {
  return `<!doctype html>
<html lang="${t.langue}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${echapper(titrePage)}</title>
<meta name="description" content="${echapper(description)}">
<link rel="canonical" href="${absolue(chemin)}">
<script>${PLATEFORME}</script>
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" type="image/png" href="/medias/icone-512.png" sizes="512x512">
<link rel="apple-touch-icon" href="/medias/icone-apple.png">
${alternatives ? `<link rel="alternate" hreflang="fr" href="${absolue(alternatives.fr)}"><link rel="alternate" hreflang="en" href="${absolue(alternatives.en)}"><link rel="alternate" hreflang="x-default" href="${absolue(alternatives.fr)}">` : ""}
<meta property="og:url" content="${absolue(chemin)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${echapper(titrePage)}">
<meta property="og:description" content="${echapper(description)}">
<meta property="og:image" content="${absolue("/medias/film-affiche-femme.webp")}">
<meta property="og:locale" content="${t.langue === "fr" ? "fr_FR" : "en_GB"}">
<meta name="theme-color" content="#f3eee5">
${ID_MESURE ? `<meta name="capsela-mesure" content="${ID_MESURE}">` : ""}
<link rel="preload" href="/medias/BodoniModa.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/styles.css?v=${VERSION_CSS}">
<script src="/site.js?v=${VERSION_JS}" defer></script>
</head>
<body>
${corps}
${ID_MESURE ? bandeauConsentement(t) : ""}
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

/**
 * LE PREMIER ÉCRAN IMMERSIF (09/12/2026, maquette de la propriétaire, puis « il faut que ce soit plus immersif », « photo plein cadre »).
 * À gauche, le bloc prune : la question, le bouton Google Play, les limites gratuites. À droite, la tenue PORTÉE en plein cadre, et
 * la même tenue composée par le moteur de l'app (planche-accueil.json), la pièce suggérée signalée.
 * La photo est recadrée en haut et en bas pour remplir le panneau : la seule exception à « les visuels en entier », voulue ici.
 *
 * LE CURSEUR AVANT / APRÈS (10/12/2026, brief « Slider interactif Tenue portée / Détails des pièces ») : la photo à gauche de la poignée,
 * la planche à droite, superposées et découpées (clip-path) selon --pos. Mêmes visuels qu'avant, appariés le 09/12/2026 (chaque pièce
 * de la planche est celle de la photo, cf. textes.mjs `scenes` et site/README.md) : rien d'inventé. On glisse à la souris ou au doigt
 * n'importe où sur l'image, au clavier par le curseur (input range, lu par les lecteurs d'écran) ; les deux libellés mènent d'un bout à
 * l'autre. Sans script : moitié-moitié, figé.
 */
function hero(t) {
  const h = t.hero;
  const suggeree = { femme: "hf-sandales.webp", homme: "hh-mocassins.webp" };
  const look = (g) => {
    const c = h.cartes[g];
    const sc = h.scenes[g];
    const etiquettes = { [suggeree[g]]: { texte: `✦ ${h.legende.suggeree}`, classe: "etiquette-suggeree" } };
    const cp = h.comparateur;
    return `<figure class="hero-look" data-pour="${g}" data-comparateur>
        <img class="vue-photo" src="/medias/${sc.photo}" alt="${echapper(sc.alt)}" width="900" height="1350"${sc.cadrage || sc.cadrageMobile ? ` style="${sc.cadrage ? `--cadrage:${sc.cadrage};` : ""}${sc.cadrageMobile ? `--cadrage-mobile:${sc.cadrageMobile}` : ""}"` : ""}${g === "femme" ? ' fetchpriority="high"' : ' loading="lazy"'}>
        <div class="vue-planche">${planche(g, { etiquettes, alt: c.alt, classe: "planche-ordi" })}${planche(`${g}Mobile`, { etiquettes, alt: c.alt, classe: "planche-mobile" })}</div>
        <div class="comparateur-poignee" aria-hidden="true"><span class="comparateur-pastille"><svg width="22" height="22" viewBox="0 0 24 24"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div>
        <input class="comparateur-curseur" type="range" min="0" max="100" step="1" value="100" aria-label="${echapper(cp.aria)}" aria-valuetext="100 %" data-comparateur-curseur>
        <figcaption class="hero-look-pied">
          <div><p class="hero-look-sur">${echapper(sc.sur)} · ${echapper(h.exemple)}</p><p class="hero-look-titre">${echapper(sc.titre)}</p></div>
          <div class="comparateur-libelles">
            <button type="button" data-comparateur-aller="100" aria-pressed="true">${echapper(cp.porte)}</button>
            <button type="button" data-comparateur-aller="0" aria-pressed="false">${echapper(cp.pieces)}</button>
          </div>
        </figcaption>
      </figure>`;
  };
  return `<div class="hero-bande"><section class="hero">
    <div class="hero-texte">
      <p class="sur">${echapper(h.sur)}</p>
      <h1 class="titre titre-hero">${titre(h.titre)}</h1>
      <p class="texte">${echapper(h.texte)}</p>
      ${appels(t, { classe: "hero-cta", sombre: true })}
    </div>
    <div class="hero-panneau">
      ${ongletsGenre(t)}
      ${GENRES.map(look).join("\n      ")}
    </div>
  </section></div>`;
}

/** Les visuels de la séquence du dressing, par genre : la photo, la pièce détourée, la planche du moteur (planche-accueil.json). */
const SEQUENCE_DRESSING = {
  femme: { photo: "elle-pull-corail.webp", hauteurPhoto: 1125, piece: "pull-corail.webp", taillePiece: [580, 657], planche: "veste" },
  homme: { photo: "lui-chemise-pexels.webp", hauteurPhoto: 1350, piece: "p-chemise-carreaux.webp", taillePiece: [676, 800], planche: "vesteHomme" },
};

/** « Dois-je photographier toute mon armoire ? » : la même pièce en trois temps, la capsule, puis la pièce partenaire. */
function dressing(t) {
  const d = t.dressing;
  const c = t.capsule;
  const pa = t.partenaire;

  const piece = (p) => `<li class="piece-capsule">
          <div class="piece-visuel"><img src="/medias/${p.fichier}" alt="" loading="lazy" width="420" height="520"></div>
          <span class="piece-nom">${echapper(p.nom)}</span>
          ${p.lien ? `<a class="piece-lien" href="${echapper(p.lien)}" rel="sponsored noopener" target="_blank">${echapper(c.voirPiece)}</a><span class="mention-affilie">${echapper(c.lienPartenaire)}</span>` : ""}
        </li>`;
  const etape = (n, e, visuel) => `<li class="etape">
        <div class="etape-visuel">${visuel}</div>
        <div class="etape-texte"><span class="etape-numero" aria-hidden="true">${n}</span><h3>${echapper(e.titre)}</h3><p>${echapper(e.texte)}</p></div>
      </li>`;
  return `<section class="dressing" id="dressing">
    <div class="section-tete">
      <p class="sur">${echapper(d.sur)}</p>
      <h2 class="titre">${titre(d.titre)}</h2>
      <p class="texte">${echapper(d.texte)}</p>
    </div>
    ${parGenre((g) => {
      // La même pièce aux trois étapes (11/12/2026) : le pull corail pour une femme, la chemise à carreaux (1470) pour un homme.
      const [e1, e2, e3] = d.etapes[g];
      const v = SEQUENCE_DRESSING[g];
      return `<ol class="etapes" aria-label="${echapper(d.etapesAria[g])}">
      ${etape(1, e1, `<img class="etape-photo${g === "homme" ? " etape-photo-homme" : ""}" src="/medias/${v.photo}" alt="${echapper(e1.alt)}" loading="lazy" width="900" height="${v.hauteurPhoto}">`)}
      ${etape(2, e2, `<div class="carte-piece" role="img" aria-label="${echapper(e2.alt)}"><img src="/medias/${v.piece}" alt="" loading="lazy" width="${v.taillePiece[0]}" height="${v.taillePiece[1]}"><span class="carte-piece-nom">${echapper(d.nomVeste[g])}</span><span class="carte-piece-sur">${echapper(d.dansDressing)}</span></div>`)}
      ${etape(3, e3, `<div class="carte-planche">${planche(v.planche, { alt: e3.alt })}</div>`)}
    </ol>`;
    })}

    <div class="capsule" id="capsule">
      <div class="capsule-tete">
        <p class="sur">${echapper(c.sur)}</p>
        <h2 class="titre titre-moyen">${titre(c.titre)}</h2>
        ${parGenre((g) => `<p class="texte">${echapper(c.texte[g])}</p>`)}
        <p class="texte capsule-complement">${echapper(c.complement)}</p>
      </div>
      <div class="capsule-corps">
        ${parGenre((g) => `<ul class="capsule-pieces" role="list">
          ${c.pieces[g].map(piece).join("\n          ")}
        </ul>`)}
        ${parGenre((g) => `<div class="capsule-ecran">${telephone(c.ecran[g], c.ecranAlt)}</div>`)}
      </div>
      <div class="capsule-pied">${appels(t, { iphone: false })}</div>
    </div>

    <div class="partenaire">
      <div class="partenaire-visuel">${compoPartenaire({ alt: pa.alt, dressing: pa.dressing, partenaire: pa.partenaire })}</div>
      <div class="partenaire-texte">
        <p class="sur">${echapper(pa.sur)}</p>
        <h2 class="titre titre-moyen">${titre(pa.titre)}</h2>
        <p class="texte">${echapper(pa.texte)}</p>
        <p class="partenaire-explication"><span class="mention-affilie">${echapper(pa.mention)}</span>${echapper(pa.explication)}</p>
        <a class="lien-fleche" href="${t.marques.chemin}">${echapper(pa.lienMarques)}${FLECHE}</a>
      </div>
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
  const e = t.exemple;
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
    <div class="exemple-profil">
      <div class="exemple-pieces" role="img" aria-label="${echapper(e.alt)}">${e.pieces.map((f) => `<span><img src="/medias/${f}" alt="" loading="lazy" width="200" height="260"></span>`).join("")}</div>
      <div class="exemple-texte"><p class="sur">${echapper(e.sur)}</p><p class="exemple-titre">${echapper(e.profil)}</p><p>${echapper(e.texte)}</p></div>
    </div>
  </section>`;
}

/** « Et pour une occasion à venir ? » : deux situations, la soirée planifiée et le week-end en valise. */
function avance(t) {
  const a = t.avance;
  const situation = (s) => `<article class="situation" id="${s.id}">
      ${parGenre((g) => `<img class="situation-photo" src="/medias/${s.genres[g].photo}" alt="${echapper(s.genres[g].alt)}" loading="lazy" width="900" height="1350">`)}
      <div class="situation-texte">
        <p class="sur">${echapper(s.sur)}</p>
        <h3 class="situation-titre">${titre(s.titre)}</h3>
        <p>${echapper(s.texte)}</p>
        <ul class="tirets">${s.points.map((x) => `<li>${echapper(x)}</li>`).join("")}</ul>
      </div>
    </article>`;
  return `<section class="avance" id="${a.id}">
    <div class="section-tete">
      <p class="sur">${echapper(a.sur)}</p>
      <h2 class="titre">${titre(a.titre)}</h2>
      <p class="texte">${echapper(a.texte)}</p>
    </div>
    <div class="situations">${a.situations.map(situation).join("\n    ")}</div>
  </section>`;
}

/**
 * L'ŒIL DE CAPSELA EN EXEMPLE (11/12/2026, brief « site vitrine », 6) : une photo de tenue et l'avis que l'app a rendu sur elle, repris
 * mot pour mot (textes.mjs, premium.oeil), DANS UN TÉLÉPHONE (demandé le même jour : « il faut que tu mettes l'avis dans un téléphone ») :
 * l'écran de l'app recomposé en HTML (titre, photo, verdict, « Ce qui fonctionne »), traduisible et net à toutes les tailles. L'écran
 * défile au doigt, à la molette ou au clavier.
 */
const ecranOeil = (o, e) => `<div class="telephone telephone-oeil" data-pour="${e.pour}">
        <div class="ecran-oeil" tabindex="0" role="region" aria-label="${echapper(o.ecranAria)}">
          <p class="ecran-titre">${titre(o.ecranTitre)}</p>
          <span class="ecran-premium">✦ Premium</span>
          <img class="ecran-photo" src="/medias/${e.photo}" alt="${echapper(e.photoAlt)}" loading="lazy" width="800" height="1032">
          <div class="ecran-carte">
            <p class="ecran-sur">✦ ${echapper(o.verdictSur)}</p>
            <p class="ecran-verdict">${titre(e.verdict)}</p>
            <ul class="ecran-tags" role="list">${e.tags.map((x) => `<li>${echapper(x)}</li>`).join("")}</ul>
            <p class="ecran-resume">${echapper(e.resume)}</p>
          </div>
          <p class="ecran-sur ecran-fonctionne">✦ ${echapper(o.fonctionne)}</p>
          <ul class="ecran-atouts" role="list">${e.atouts.map((a) => `<li><strong>${echapper(a.titre)}</strong><span>${echapper(a.texte)}</span></li>`).join("")}</ul>
        </div>
      </div>`;

// Un exemple par genre (11/12/2026 : l'avis homme, style Classique chic, Pexels 6207053) : le choix Femme / Homme du site montre le sien.
const oeilDeCapsela = (o) => `<div class="oeil">
      <div class="oeil-tete"><p class="sur">${echapper(o.sur)}</p><h3 class="titre titre-moyen">${titre(o.titre)}</h3><p class="texte">${echapper(o.texte)}</p>${o.exemples.map((e) => `<p class="oeil-mention" data-pour="${e.pour}">${echapper(e.mention)}</p>`).join("")}</div>
      ${o.exemples.map((e) => ecranOeil(o, e)).join("\n      ")}
    </div>`;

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
    ${oeilDeCapsela(p.oeil)}
    <p class="prix-paiement">${echapper(p.paiement)}</p>
    ${appels(t, { classe: "appels-centre", iphone: false })}
  </section>`;
}

/**
 * LA GALERIE DES STYLES (09/12/2026, demandé : « remplace la galerie actuelle de la rubrique Mon style par une galerie qui reprend la
 * carte Styles de l'application »). Une carte à la fois, composée comme DecouverteStyles : la composition à plat à gauche, les trois
 * looks portés empilés à droite (public/images/styles, copies allégées dans site/medias/styles-app), le nom et la description dessous.
 * Seule interaction : passer d'un style à l'autre (flèches, balayage, nom du style). Ni cœur, ni « Pas pour moi », ni sélection :
 * consulter une carte ne crée aucun choix. La piste défile horizontalement avec un aimant par carte : le balayage est celui du
 * navigateur, le défilement vertical de la page reste intact, et sans script toutes les cartes restent accessibles en faisant défiler.
 * Elle remplace le chapitre « Ton style » et l'ancienne grille d'une photo par style (pas de doublon) ; l'ancre #style y mène.
 */
function galerieStyles(t) {
  const s = t.style;
  const G = s.galerie;
  const fleche = (sens) =>
    `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${sens < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const noms = (g) => `<nav class="sg-noms" aria-label="${echapper(G.noms)}"><ol>${G[g].liste
    .map(([, nom], i) => `<li><button type="button" data-sg-aller="${i}"${i === 0 ? ' aria-current="true"' : ""}>${echapper(nom)}</button></li>`)
    .join("")}</ol></nav>`;
  const galerie = (g) => {
    const liste = G[g].liste;
    const cartes = liste
      .map(
        ([slug, nom, desc], i) => `<figure class="sg-carte" data-sg-carte="${i}" role="group" aria-roledescription="${t.langue === "fr" ? "diapositive" : "slide"}" aria-label="${i + 1} ${G.sur} ${liste.length} : ${echapper(nom)}">
          <div class="sg-visuels">
            <img class="sg-compo" src="/medias/styles-app/${g}/${slug}.webp" alt="${echapper(G.compo.replace("%s", nom))}" width="720" height="960"${i ? ' loading="lazy"' : ""} draggable="false">
            <div class="sg-looks">${[1, 2, 3].map((k) => `<img src="/medias/styles-app/looks/${g}/${slug}-${k}.webp" alt="${echapper(`${nom}, look ${k}`)}" width="480" height="640" loading="lazy" draggable="false">`).join("")}</div>
          </div>
          <figcaption><strong>${echapper(nom)}</strong><span>${echapper(desc)}</span></figcaption>
        </figure>`
      )
      .join("\n");
    return `<div class="sg-galerie" data-sg role="region" aria-roledescription="${t.langue === "fr" ? "carrousel" : "carousel"}" aria-label="${echapper(G.carte)}">
      <div class="sg-piste" data-sg-piste tabindex="0">${cartes}</div>
      <div class="sg-commandes">
        <button type="button" class="sg-fleche" data-sg-prec aria-label="${echapper(G.precedent)}">${fleche(-1)}</button>
        <p class="sg-position" aria-live="polite"><span data-sg-n>1</span> / ${liste.length}</p>
        <button type="button" class="sg-fleche" data-sg-suiv aria-label="${echapper(G.suivant)}">${fleche(1)}</button>
      </div>
    </div>`;
  };
  return `<section class="sg" id="${s.id}" aria-labelledby="sg-titre">
    <div class="sg-gauche">
      <div class="sg-intro">
        <p class="sur">${echapper(s.sur)}</p>
        <h2 class="titre" id="sg-titre">${titre(s.titre)}</h2>
        <p class="texte">${echapper(s.texte)}</p>
        <div class="sg-onglets">${ongletsGenre(t)}</div>
      </div>
      ${parGenre(noms)}
    </div>
    <div class="sg-droite">${parGenre(galerie)}</div>
  </section>`;
}

function accueil(t) {
  const corps = `${entete(t, { surAccueil: true })}
<main>
  ${hero(t)}

  ${dressing(t)}

  ${galerieStyles(t)}

  ${personnalisation(t)}

  ${avance(t)}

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
    ${appels(t, { classe: "appels-centre" })}
  </section>
</main>
${pied(t)}`;
  return document(t, corps, { titrePage: t.titrePage, description: t.description, chemin: accueilDe(t), alternatives: { fr: "/", en: "/en/" } });
}

/**
 * « COMMENT ÇA FONCTIONNE » (11/12/2026, demandé : « trouve un moyen de les afficher de façon plus sympathique visuellement ») : cinq
 * cartes laissaient la cinquième seule sur sa ligne. Trois colonnes, une icône au trait par carte (dans l'ordre des items de textes.mjs :
 * catalogue, neutralité, stock, suivi, mention), et une sixième carte prune qui mène au formulaire.
 */
const icone = (d) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONES_FONCTIONS = [
  icone('<path d="M12 6.5a1.8 1.8 0 1 1 1.8 1.8c-.8 0-1.8.5-1.8 1.4v.8"/><path d="M12 10.5 3.5 16.2a1 1 0 0 0 .6 1.8h15.8a1 1 0 0 0 .6-1.8L12 10.5Z"/>'),
  icone('<path d="M12 4v16M6 20h12M5 8h14"/><path d="M5 8l-2.5 6a3 3 0 0 0 5 0L5 8ZM19 8l-2.5 6a3 3 0 0 0 5 0L19 8Z"/>'),
  icone('<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 20v-4h-4"/>'),
  icone('<path d="M4 19V5M4 19h16"/><path d="M8 15l3.5-4 3 2.5L20 7"/>'),
  icone('<path d="M3.5 12.5V5a1.5 1.5 0 0 1 1.5-1.5h7.5l8 8a1.5 1.5 0 0 1 0 2.1l-6.4 6.4a1.5 1.5 0 0 1-2.1 0l-8.5-8.5Z"/><circle cx="8" cy="8" r="1.4"/>'),
];

const ICONE_APPEL = icone('<path d="M4 6.5h16v11H4z"/><path d="m4 7 8 6 8-6"/>');

/** La page « Pour les marques » (vouvoiement) : un exemple visuel, le fonctionnement confirmé, le pilote, et la prise de contact. */
function pageMarques(t, autre) {
  const m = t.marques;
  const ex = m.exemple;
  const fiche = `<div class="fiche-maquette" role="img" aria-label="${echapper(ex.fiche.alt)}">
        <p class="fiche-entete">✦ ${echapper(ex.fiche.entete)}</p>
        <div class="fiche-photo"><img src="/medias/cf-bottines.webp" alt="" loading="lazy" width="620" height="672"></div>
        <p class="fiche-marque">${echapper(ex.fiche.marque)}</p>
        <p class="fiche-nom">${echapper(ex.fiche.nom)}</p>
        <span class="fiche-bouton">${echapper(ex.fiche.bouton)}${EXTERNE}</span>
        <span class="fiche-mention">${echapper(ex.fiche.mention)}</span>
      </div>`;
  const c = m.contact;
  const corps = `${entete(t, { autreLangue: autre, surMarques: true })}
<main class="marques">
  <section class="marques-hero">
    <p class="sur">${echapper(m.sur)}</p>
    <h1 class="titre titre-hero">${titre(m.titre)}</h1>
    <p class="texte texte-centre">${echapper(m.texte)}</p>
    <div class="boutons boutons-centre">
      <a class="bouton bouton-plein hero-cta" href="#contact">${echapper(m.cta)}</a>
      <a class="lien-fleche" href="#exemple">${echapper(m.voirExemple)}${FLECHE_BAS}</a>
    </div>
  </section>

  <section class="marques-exemple" id="exemple">
    <div class="section-tete">
      <p class="sur">${echapper(ex.sur)}</p>
      <h2 class="titre">${titre(ex.titre)}</h2>
    </div>
    <div class="exemple-grille">
      <div class="exemple-tenue">${compoPartenaire({ alt: ex.alt, dressing: ex.dressing, partenaire: ex.partenaire })}</div>
      <div class="exemple-zoom" aria-hidden="true">${FLECHE}</div>
      ${fiche}
    </div>
    <ol class="trois-temps">
      ${ex.etapes.map((e, i) => `<li><span class="etape-numero" aria-hidden="true">${i + 1}</span><h3>${echapper(e.titre)}</h3><p>${echapper(e.texte)}</p></li>`).join("\n      ")}
    </ol>
    <p class="note">${echapper(ex.note)}</p>
  </section>

  <section class="marques-fonctionnement">
    <h2 class="titre centre">${titre(m.fonctionnement.titre)}</h2>
    <ul class="fonctions" role="list">
      ${m.fonctionnement.items.map((x, i) => `<li><span class="fonction-icone" aria-hidden="true">${ICONES_FONCTIONS[i] ?? ""}</span><h3>${echapper(x.titre)}</h3><p>${echapper(x.texte)}</p></li>`).join("\n      ")}
      <li class="fonction-appel"><span class="fonction-icone" aria-hidden="true">${ICONE_APPEL}</span><h3>${echapper(m.fonctionnement.appel.titre)}</h3><p>${echapper(m.fonctionnement.appel.texte)}</p><a class="bouton fonction-appel-bouton" href="#contact">${echapper(m.cta)}${FLECHE}</a></li>
    </ul>
  </section>

  <section class="marques-pilote">
    <h2 class="titre">${titre(m.pilote.titre)}</h2>
    <div>
      <p class="texte">${echapper(m.pilote.texte)}</p>
      <ul class="tirets">${m.pilote.points.map((x) => `<li>${echapper(x)}</li>`).join("")}</ul>
      <p class="texte pilote-fournir">${echapper(m.pilote.aFournir)}</p>
    </div>
  </section>

  <section class="marques-contact" id="contact">
    <h2 class="titre">${titre(c.titre)}</h2>
    <form class="formulaire-marque" action="mailto:${EMAIL_CONTACT}" method="post" enctype="text/plain" data-envoi="${ENVOI_MARQUE}" data-langue="${t.langue}" data-texte-envoi="${echapper(c.envoi)}">
      <label>${echapper(c.marque)}<input name="marque" type="text" autocomplete="organization" maxlength="120" required></label>
      <label>${echapper(c.site)}<input name="site" type="text" inputmode="url" autocomplete="url" placeholder="https://" maxlength="300" required></label>
      <label>${echapper(c.email)}<input name="email" type="email" autocomplete="email" maxlength="200" required></label>
      <label class="champ-piege" aria-hidden="true">${echapper(c.piege)}<input name="adresse" type="text" tabindex="-1" autocomplete="off"></label>
      <p class="formulaire-echec" role="alert" hidden>${echapper(c.echec)}</p>
      <button class="bouton bouton-plein" type="submit">${echapper(c.bouton)}</button>
    </form>
    <div class="formulaire-recu" role="status" tabindex="-1" hidden><p class="formulaire-recu-titre">${echapper(c.recu)}</p><p>${echapper(c.recuTexte)}</p></div>
    <p class="contact-repli">${echapper(c.repli)} <a href="mailto:${EMAIL_CONTACT}?subject=${encodeURIComponent(c.objet)}">${EMAIL_CONTACT}</a></p>
  </section>
</main>
${pied(t)}`;
  return document(t, corps, { titrePage: m.titrePage, description: m.description, chemin: m.chemin, alternatives: { fr: TEXTES.fr.marques.chemin, en: TEXTES.en.marques.chemin } });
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
        const href = m.href;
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
  const corps = `${entete(t, { autreLangue: "/en/" })}
<main class="legal">
${rendreBlocs(lireMarkdown(source))}
</main>
${pied(t)}`;
  // cleanUrls (site/vercel.json) : la page est servie à /legal/<slug>, son adresse canonique.
  return document(t, corps, { titrePage: `${doc.titre} | Capsela`, description: doc.sousTitre, chemin: `/legal/${doc.slug}` });
}

rmSync(DIST, { recursive: true, force: true });
mkdirSync(join(DIST, "en"), { recursive: true });
mkdirSync(join(DIST, "legal"), { recursive: true });
cpSync(join(ICI, "medias"), join(DIST, "medias"), { recursive: true });
cpSync(join(ICI, "styles.css"), join(DIST, "styles.css"));
cpSync(join(ICI, "site.js"), join(DIST, "site.js"));
// LE FAVICON (10/12/2026, signalé : « il manque le favicon ») : l'icône de l'app, copiée dans site/medias ; le .ico aussi à la racine, où
// les navigateurs le cherchent d'eux-mêmes. Depuis le 11/12/2026 : l'isologo crème sur un carré prune (demandé : « mets l'isologo crème
// sur le site car il n'est pas visible en prune » — un isologo prune sur fond transparent disparaissait dans un onglet sombre ; le carré
// prune le garde lisible sur un onglet clair comme sombre). favicon.ico, icone-512.png, icone-apple.png ; l'app web garde les siennes.
cpSync(join(ICI, "medias", "favicon.ico"), join(DIST, "favicon.ico"));
writeFileSync(join(DIST, "index.html"), accueil(TEXTES.fr));
writeFileSync(join(DIST, "en", "index.html"), accueil(TEXTES.en));
for (const [t, autre] of [[TEXTES.fr, TEXTES.en.marques.chemin], [TEXTES.en, TEXTES.fr.marques.chemin]]) {
  mkdirSync(join(DIST, t.marques.chemin), { recursive: true });
  writeFileSync(join(DIST, t.marques.chemin, "index.html"), pageMarques(t, autre));
}
for (const doc of DOCUMENTS_LEGAUX) writeFileSync(join(DIST, "legal", `${doc.slug}.html`), pageLegale(TEXTES.fr, doc));

/**
 * LE SITEMAP ET LE ROBOTS.TXT (11/12/2026, brief « site vitrine », 5) : les pages publiques, en URL absolues sur www.capsela.app ; l'accueil
 * et la page des marques avec leur traduction (xhtml:link). Les textes légaux n'existent qu'en français.
 */
const paires = [
  ["/", "/en/"],
  [TEXTES.fr.marques.chemin, TEXTES.en.marques.chemin],
];
const urlSitemap = (loc, alt) =>
  `  <url><loc>${absolue(loc)}</loc>${alt ? `<xhtml:link rel="alternate" hreflang="fr" href="${absolue(alt.fr)}"/><xhtml:link rel="alternate" hreflang="en" href="${absolue(alt.en)}"/><xhtml:link rel="alternate" hreflang="x-default" href="${absolue(alt.fr)}"/>` : ""}</url>`;
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${paires.flatMap(([fr, en]) => [urlSitemap(fr, { fr, en }), urlSitemap(en, { fr, en })]).join("\n")}
${DOCUMENTS_LEGAUX.map((doc) => urlSitemap(`/legal/${doc.slug}`)).join("\n")}
</urlset>
`;
writeFileSync(join(DIST, "sitemap.xml"), sitemap);
writeFileSync(join(DIST, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${absolue("/sitemap.xml")}\n`);
// APP-ADS.TXT (17/12/2026, demandé par AdMob : « Configurer un fichier app-ads.txt pour vos applications »). Le compte AdMob de l'app
// est celui de l'identifiant d'éditeur pub-8810789159045375 (variable ADMOB_APP_ID des builds ; arbitré le même jour : « restons sur
// celui-ci »). Le fichier se lit à la racine du domaine déclaré comme site du développeur dans les stores.
writeFileSync(join(DIST, "app-ads.txt"), "google.com, pub-8810789159045375, DIRECT, f08c47fec0942fa0\n");
console.log(`Site construit : 2 accueils, 2 pages marques, ${DOCUMENTS_LEGAUX.length} pages légales, sitemap.xml, robots.txt et app-ads.txt, dans ${DIST}`);
