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
