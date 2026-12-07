/*
 * Les sections numérotées (07/12/2026, sur le modèle envoyé) : la fonction en cours se met en avant à tour de rôle, et le téléphone
 * montre la capture qui lui correspond. Un clic choisit une fonction et arrête la ronde de cette section. La ronde ne tourne que
 * quand la section est à l'écran, et jamais si le système demande moins d'animations.
 */
(() => {
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DUREE = 4200;
  document.querySelectorAll("[data-ronde]").forEach((section) => {
    const points = [...section.querySelectorAll(".point")];
    const img = section.querySelector(".telephone img");
    if (!points.length) return;
    let i = 0, minuterie = null, arretee = false;
    const choisir = (n) => {
      i = n;
      points.forEach((p, k) => { p.classList.toggle("actif", k === n); p.setAttribute("aria-pressed", String(k === n)); });
      if (!img || !points[n].dataset.ecran) return;
      const src = "/medias/" + points[n].dataset.ecran;
      if (!img.src.endsWith(src)) { img.classList.add("change"); setTimeout(() => { img.src = src; img.classList.remove("change"); }, 220); }
    };
    points.forEach((p, k) => p.addEventListener("click", () => { arretee = true; clearInterval(minuterie); choisir(k); }));
    if (reduit) return;
    new IntersectionObserver((entrees) => {
      entrees.forEach((e) => {
        clearInterval(minuterie);
        if (e.isIntersecting && !arretee) minuterie = setInterval(() => choisir((i + 1) % points.length), DUREE);
      });
    }, { threshold: 0.4 }).observe(section);
  });
})();
