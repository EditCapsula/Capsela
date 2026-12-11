/*
 * L'ONGLET FEMME / HOMME DU SITE (07/12/2026, demandé : « un tab Femme / Homme, valable pour toutes les strates »). Le choix bascule
 * toutes les parties marquées data-pour (photos, tenues, captures, styles) et reste en mémoire sur cet appareil. Sans script, ou si
 * le navigateur refuse la mémoire, le site s'affiche en version femme.
 */
(() => {
  const racine = document.documentElement;
  const appliquer = (genre) => {
    racine.dataset.genre = genre;
    document.querySelectorAll("[data-genre-choix]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.genreChoix === genre)));
  };
  let garde = null;
  try {
    garde = localStorage.getItem("capsela-genre");
  } catch {
    garde = null;
  }
  appliquer(garde === "homme" ? "homme" : "femme");

  // La hauteur réelle de l'en-tête (il change de hauteur entre ordinateur et téléphone) : une ancre ne cache jamais un titre dessous.
  const entete = document.querySelector(".entete");
  const mesurer = () => entete && racine.style.setProperty("--hauteur-entete", `${entete.offsetHeight}px`);
  mesurer();
  window.addEventListener("resize", mesurer);

  // Le menu des sections se referme quand on choisit une section.
  document.querySelectorAll(".menu-mobile nav a").forEach((lien) =>
    lien.addEventListener("click", () => lien.closest("details")?.removeAttribute("open"))
  );
  // LE BOUTON DE L'EN-TÊTE (09/12/2026, brief : « évite la répétition immédiate du bouton de téléchargement ») : sur l'accueil, il
  // n'apparaît qu'une fois le bouton du premier écran sorti de la vue. Sans script, ou ailleurs que sur l'accueil, il reste visible.
  const ctaHero = document.querySelector(".hero-cta");
  if (ctaHero && "IntersectionObserver" in window) {
    racine.classList.add("cta-hero-suivi");
    new IntersectionObserver(([e]) => racine.classList.toggle("cta-hero-visible", e.isIntersecting)).observe(ctaHero);
  }

  /*
   * LA PROPOSITION D'UNE MARQUE (09/12/2026 ; envoi direct le 11/12/2026, brief « site vitrine », 4) : le formulaire part vers la fonction
   * demande-marque (data-envoi). Pendant l'envoi, le bouton est désactivé (pas de double envoi). « Votre demande a bien été reçue » ne
   * s'affiche qu'après la confirmation du serveur ({ ok: true }) ; l'événement demande_marque part alors, seulement si la mesure a été
   * acceptée (suivre). En cas d'échec, les champs restent remplis et le bouton revient : on peut réessayer, ou écrire (lien e-mail).
   * Sans script, le formulaire part en mailto brut (action du formulaire).
   */
  document.querySelectorAll(".formulaire-marque").forEach((form) => {
    const bouton = form.querySelector('button[type="submit"]');
    const libelle = bouton.textContent;
    const echec = form.querySelector(".formulaire-echec");
    const recu = form.parentElement.querySelector(".formulaire-recu");
    let enCours = false;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (enCours || !form.reportValidity()) return;
      const donnees = new FormData(form);
      const champ = (n) => String(donnees.get(n) ?? "").trim();
      enCours = true;
      bouton.disabled = true;
      bouton.setAttribute("aria-busy", "true");
      bouton.textContent = form.dataset.texteEnvoi;
      echec.hidden = true;
      let confirme = false;
      try {
        const controle = new AbortController();
        const minuteur = setTimeout(() => controle.abort(), 15000);
        const rep = await fetch(form.dataset.envoi, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ marque: champ("marque"), site: champ("site"), email: champ("email"), adresse: champ("adresse"), langue: form.dataset.langue }),
          signal: controle.signal,
        });
        clearTimeout(minuteur);
        const corps = await rep.json().catch(() => null);
        confirme = rep.ok && corps?.ok === true;
      } catch {
        confirme = false;
      }
      enCours = false;
      bouton.disabled = false;
      bouton.removeAttribute("aria-busy");
      bouton.textContent = libelle;
      if (!confirme) {
        echec.hidden = false;
        return;
      }
      form.hidden = true;
      recu.hidden = false;
      recu.focus();
      window.capselaSuivre?.("demande_marque", { langue: document.documentElement.lang });
    });
  });

  /*
   * LA MESURE D'AUDIENCE (09/12/2026, demandé : « intègre Google Analytics »). Les mêmes règles que l'app (consent.ts, mesureAudience.ts) :
   * rien n'est chargé ni déposé avant « Accepter » ; refuser est aussi simple qu'accepter ; le choix vaut six mois, puis la question est
   * reposée ; « Gérer les cookies » (pied de page) la repose à tout moment. Cookies _ga : 13 mois au plus, jamais prolongés à chaque visite.
   * Le site a sa propre propriété Google Analytics, séparée de l'app : sans son ID (balise capsela-mesure absente), rien ne se passe.
   * Événements : `clic_store` (store, emplacement) à chaque bouton Google Play ; `clic_web` (emplacement, plateforme) vers l'app web
   * (11/12/2026) ; `demande_marque` quand le serveur a confirmé la réception d'une demande de marque.
   */
  const CLE_CONSENTEMENT = "capsela-site-consentement";
  const SIX_MOIS = 182 * 24 * 3600 * 1000;
  const idMesure = document.querySelector('meta[name="capsela-mesure"]')?.content;
  const bandeau = document.querySelector(".bandeau-consentement");
  const lireChoix = () => {
    try {
      const v = JSON.parse(localStorage.getItem(CLE_CONSENTEMENT) || "null");
      return v && Date.now() - v.le < SIX_MOIS ? v.etat : null;
    } catch {
      return null;
    }
  };
  const ecrireChoix = (etat) => {
    try {
      localStorage.setItem(CLE_CONSENTEMENT, JSON.stringify({ etat, le: Date.now() }));
    } catch {
      /* mémoire refusée : le choix vaut pour cette visite */
    }
  };
  let mesureChargee = false;
  const chargerMesure = () => {
    if (mesureChargee || !idMesure) return;
    mesureChargee = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag("js", new Date());
    window.gtag("set", "user_properties", { plateforme_capsela: "site" });
    window.gtag("config", idMesure, { cookie_expires: 13 * 30 * 24 * 3600, cookie_update: false });
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(idMesure)}`;
    document.head.appendChild(script);
  };
  const effacerCookiesMesure = () =>
    document.cookie.split(";").map((c) => c.split("=")[0].trim()).filter((n) => n.startsWith("_ga")).forEach((n) => {
      const domaines = ["", location.hostname, `.${location.hostname.split(".").slice(-2).join(".")}`];
      domaines.forEach((d) => (document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d ? `; domain=${d}` : ""}`));
    });
  const suivre = (nom, parametres) => {
    if (typeof window.gtag === "function") window.gtag("event", nom, { ...parametres, transport_type: "beacon" });
  };
  window.capselaSuivre = suivre;
  const choixInitial = lireChoix();
  if (choixInitial === "accepte") chargerMesure();
  else if (choixInitial === null && bandeau && idMesure) bandeau.hidden = false;

  document.addEventListener("click", (e) => {
    const cible = e.target instanceof Element ? e.target : null;
    const decision = cible?.closest("[data-consentement]");
    if (decision) {
      const etat = decision.dataset.consentement;
      const avant = lireChoix();
      ecrireChoix(etat);
      if (bandeau) bandeau.hidden = true;
      if (etat === "accepte") chargerMesure();
      else if (mesureChargee || avant === "accepte") {
        // Retirer son accord : les cookies de mesure sont effacés, et la page rechargée sans Google Analytics.
        effacerCookiesMesure();
        location.reload();
      }
      return;
    }
    if (cible?.closest("[data-consentement-ouvrir]")) {
      if (bandeau) bandeau.hidden = false;
      bandeau?.querySelector("button")?.focus();
      return;
    }
    const emplacementDe = (el) => (el.closest("header") ? "entete" : el.closest("section")?.id || el.closest("section")?.className.split(" ")[0] || "page");
    const store = cible?.closest('a[href*="play.google.com"]');
    if (store) suivre("clic_store", { store: "google_play", emplacement: emplacementDe(store) });
    const web = cible?.closest('[data-appel="web"]');
    if (web) suivre("clic_web", { emplacement: emplacementDe(web), plateforme: racine.dataset.plateforme || "inconnu" });
  });

  // LE CURSEUR DU HERO (10/12/2026) : la photo portée à gauche de la poignée, les pièces à droite. On glisse à la souris ou au doigt
  // n'importe où sur l'image (le défilement vertical reste au navigateur : touch-action pan-y), au clavier par le curseur ; les deux
  // libellés mènent d'un bout à l'autre.
  // AU PREMIER AFFICHAGE (11/12/2026, brief « site vitrine », 2) : la tenue portée en entier (curseur à 100 %), la pastille gardée dans
  // l'image (--decalage) ; une seule fois, à l'arrivée à l'écran, elle glisse un peu vers la gauche puis revient : on voit qu'elle se tire.
  const douxHero = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("[data-comparateur]").forEach((fig) => {
    const curseur = fig.querySelector("[data-comparateur-curseur]");
    const libelles = fig.querySelectorAll("[data-comparateur-aller]");
    const pastille = fig.querySelector(".comparateur-pastille");
    const decaler = (pos) => {
      // La pastille (48 px) reste entière dans l'image même au bord : elle se décale vers l'intérieur, la ligne reste à sa place.
      const l = fig.clientWidth;
      if (!l || !pastille) return;
      const x = (pos / 100) * l;
      fig.style.setProperty("--decalage", `${Math.min(l - 30, Math.max(30, x)) - x}px`);
    };
    const poser = (v) => {
      const pos = Math.max(0, Math.min(100, v));
      fig.style.setProperty("--pos", `${pos}%`);
      decaler(pos);
      curseur.value = String(Math.round(pos));
      curseur.setAttribute("aria-valuetext", `${Math.round(pos)} %`);
      libelles.forEach((l) => l.setAttribute("aria-pressed", String(Number(l.dataset.comparateurAller) === Math.round(pos))));
    };
    const depuisPointeur = (e) => {
      const r = fig.getBoundingClientRect();
      return ((e.clientX - r.left) / r.width) * 100;
    };
    let actif = null;
    fig.addEventListener("pointerdown", (e) => {
      if (e.target instanceof Element && e.target.closest("button, a, .onglets-genre")) return;
      actif = e.pointerId;
      fig.setPointerCapture(e.pointerId);
      fig.classList.add("glisse");
      poser(depuisPointeur(e));
    });
    fig.addEventListener("pointermove", (e) => {
      if (actif === e.pointerId) poser(depuisPointeur(e));
    });
    const finir = (e) => {
      if (actif !== e.pointerId) return;
      actif = null;
      fig.classList.remove("glisse");
    };
    fig.addEventListener("pointerup", finir);
    fig.addEventListener("pointercancel", finir);
    curseur.addEventListener("input", () => poser(Number(curseur.value)));
    // Les libellés mènent d'un bout à l'autre en glissant, image par image (la pastille suit la ligne, cf. decaler).
    let animation = 0;
    const animer = (vers) => {
      cancelAnimationFrame(animation);
      const depuis = Number(curseur.value);
      if (!douxHero) return poser(vers);
      const debut = performance.now();
      const pas = (maintenant) => {
        const t = Math.min(1, (maintenant - debut) / 700);
        const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        poser(depuis + (vers - depuis) * e);
        if (t < 1) animation = requestAnimationFrame(pas);
      };
      animation = requestAnimationFrame(pas);
    };
    libelles.forEach((l) => l.addEventListener("click", () => animer(Number(l.dataset.comparateurAller))));
    poser(100);
    window.addEventListener("resize", () => decaler(Number(curseur.value)));
    if (!douxHero || !("IntersectionObserver" in window)) return;
    // L'invitation, image par image (la pastille suit la ligne) : 100 → 84 → 100 en 1,4 s, interrompue dès qu'on touche au curseur.
    let touche = false;
    fig.addEventListener("pointerdown", () => (touche = true));
    curseur.addEventListener("input", () => (touche = true));
    libelles.forEach((l) => l.addEventListener("click", () => (touche = true)));
    const obs = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      obs.disconnect();
      const debut = performance.now() + 500;
      const pas = (maintenant) => {
        if (touche) return;
        const t = Math.max(0, Math.min(1, (maintenant - debut) / 1400));
        poser(100 - 16 * Math.sin(Math.PI * t));
        if (t < 1) requestAnimationFrame(pas);
      };
      requestAnimationFrame(pas);
    }, { threshold: 0.4 });
    obs.observe(fig);
  });
  // LA GALERIE DES STYLES (09/12/2026) : une carte à la fois. La piste défile horizontalement avec un aimant par carte (balayage du
  // navigateur, défilement vertical intact) ; flèches, nom du style et touches ← → y mènent. Aucun choix n'est enregistré.
  const doux = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("[data-sg]").forEach((galerie) => {
    const piste = galerie.querySelector("[data-sg-piste]");
    const cartes = [...piste.querySelectorAll("[data-sg-carte]")];
    const compteur = galerie.querySelector("[data-sg-n]");
    const noms = document.querySelectorAll(`.sg-noms[data-pour="${galerie.dataset.pour}"] [data-sg-aller]`);
    let actuel = 0;
    let visee = null; // pendant un défilement lancé par une flèche ou un nom : la carte visée (le compteur ne passe pas par les autres)
    let delai = 0;
    const marquer = (i) => {
      if (i === actuel) return;
      actuel = i;
      compteur.textContent = String(i + 1);
      noms.forEach((b, k) => (k === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
    };
    const aller = (i) => {
      const k = (i + cartes.length) % cartes.length;
      visee = k;
      clearTimeout(delai);
      delai = setTimeout(() => (visee = null), 900);
      piste.scrollTo({ left: cartes[k].offsetLeft, behavior: doux ? "smooth" : "auto" });
      marquer(k);
    };
    let attente = 0;
    piste.addEventListener("scroll", () => {
      cancelAnimationFrame(attente);
      attente = requestAnimationFrame(() => {
        if (!piste.clientWidth) return;
        const i = Math.max(0, Math.min(cartes.length - 1, Math.round(piste.scrollLeft / piste.clientWidth)));
        if (visee !== null) {
          if (i === visee) visee = null;
          return;
        }
        marquer(i);
      });
    }, { passive: true });
    galerie.querySelector("[data-sg-prec]").addEventListener("click", () => aller(actuel - 1));
    galerie.querySelector("[data-sg-suiv]").addEventListener("click", () => aller(actuel + 1));
    noms.forEach((b, k) => b.addEventListener("click", () => aller(k)));
    piste.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        aller(actuel + (e.key === "ArrowRight" ? 1 : -1));
      }
    });
  });

  document.addEventListener("click", (e) => {
    const bouton = e.target instanceof Element ? e.target.closest("[data-genre-choix]") : null;
    if (!bouton) return;
    appliquer(bouton.dataset.genreChoix);
    try {
      localStorage.setItem("capsela-genre", bouton.dataset.genreChoix);
    } catch {
      /* mémoire refusée : le choix vaut pour cette visite */
    }
  });
})();
