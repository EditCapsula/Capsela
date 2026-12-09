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

  // LA PROPOSITION D'UNE MARQUE (09/12/2026) : aucun service de formulaire n'est relié au site ; le message prérempli s'ouvre dans la
  // messagerie, vers l'adresse de contact existante. Sans script, le formulaire part en mailto brut (action du formulaire).
  document.querySelectorAll(".formulaire-marque").forEach((form) =>
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const champ = (n) => String(new FormData(form).get(n) ?? "").trim();
      const corps = form.dataset.corps.replace("{marque}", champ("marque")).replace("{site}", champ("site")).replace("{email}", champ("email"));
      window.location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(`${form.dataset.objet} : ${champ("marque")}`)}&body=${encodeURIComponent(corps)}`;
    })
  );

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
