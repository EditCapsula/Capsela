// LES CAPTURES DES STORES (04/12/2026, cf. src/lib/vitrine.ts). L'app construite en mode vitrine est servie sur http://localhost:3000 ;
// ce script ouvre, pour chaque profil de démo (femme, homme), les écrans choisis par la propriétaire — la tenue du jour, le dressing,
// la capsule, la valise, le profil stylistique — et les capture au format iPhone 6,9 pouces (430 × 932 points, ×3 : 1290 × 2796).
// Aucun compte, aucune écriture : un profil de démo dans le stockage du navigateur. Usage : node scripts/vitrine/captures.mjs <dossier>
import { createRequire } from "module";
import { mkdirSync } from "fs";

// Playwright : celui du projet sur GitHub (installé par le workflow), celui de la machine ailleurs.
const { chromium } = createRequire(import.meta.url)("playwright");

const SORTIE = process.argv[2] || "sorties/captures";
const BASE = process.env.VITRINE_URL || "http://localhost:3000";
mkdirSync(SORTIE, { recursive: true });

const prefs = {
  notifEnabled: false,
  notifTime: "08:00",
  geoConsent: false,
  weatherFromGeo: false,
  unitSystem: "metric",
  workDays: ["Lun", "Mar", "Mer", "Jeu", "Ven"],
  onVacation: false,
  conges: [],
  visitesVues: ["accueil", "dressing", "capsule"],
};
const PROFILS = {
  femme: { displayName: "Léa", trancheAge: "25_34", gender: "femme", city: "Paris", styles: ["minimaliste", "casual_chic"], completed: true, tailleHaut: "S", tailleBas: "36", pointure: "38", prefs },
  homme: { displayName: "Thomas", trancheAge: "25_34", gender: "homme", city: "Paris", styles: ["minimaliste", "casual_chic"], completed: true, tailleHaut: "M", tailleBas: "42", pointure: "43", prefs },
};

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function attendreImages(page) {
  await page
    .waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 15000 })
    .catch(() => console.log("  (des images n'ont pas fini de charger)"));
  await pause(600);
}

async function ecran(page, nom, genre) {
  await attendreImages(page);
  await page.screenshot({ path: `${SORTIE}/${genre}-${nom}.png` });
  console.log(`  ${genre}-${nom}.png`);
}

const browser = await chromium.launch();
for (const [genre, profil] of Object.entries(PROFILS)) {
  console.log(`Profil ${genre}`);
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, locale: "fr-FR", hasTouch: true });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("  ERREUR", e.message.slice(0, 160)));
  await page.goto(BASE);
  await page.evaluate((p) => {
    localStorage.clear();
    localStorage.setItem("capsela.demo.auth", JSON.stringify({ email: "demo@capsela.app", profile: p, creeLe: "2026-11-01T09:00:00.000Z" }));
    localStorage.setItem("capsela.analyticsConsent", JSON.stringify({ state: "denied", at: Date.now() }));
  }, profil);
  await page.reload();
  await pause(7000);
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  // La bannière « Mesure d'audience » de la version construite : refusée, comme une personne qui ne veut pas de statistiques.
  await page.getByRole("button", { name: /^Refuser$/i }).first().click({ timeout: 3000 }).catch(() => {});
  await pause(800);

  // 1. La tenue du jour.
  await ecran(page, "1-tenue", genre);

  // 2. Le dressing.
  await page.getByRole("button", { name: /^Dressing$/ }).first().click({ timeout: 5000 }).catch(() => console.log("  pas d'onglet Dressing"));
  await pause(2500);
  await ecran(page, "2-dressing", genre);

  // 3. La capsule.
  await page.getByRole("button", { name: /^Capsule$/ }).first().click({ timeout: 5000 }).catch(() => console.log("  pas d'onglet Capsule"));
  await pause(3000);
  await ecran(page, "3-capsule", genre);

  // 4. La valise : Bangkok, en Thaïlande (04/12/2026, demandé : « une destination en Asie »), dans quelques jours, cinq nuits.
  await page.getByRole("button", { name: /Actions rapides/ }).click({ timeout: 5000 }).catch(() => console.log("  pas de « + »"));
  await pause(500);
  await page.getByText("Préparer une valise").click({ timeout: 5000 }).catch(() => console.log("  pas de « Préparer une valise »"));
  await pause(1500);
  await page.locator("input").first().fill("Bangkok");
  await pause(1200);
  await page.getByText("Utiliser « Bangkok »").click({ timeout: 4000 }).catch(() => console.log("  pas de « Utiliser »"));
  await pause(600);
  const jour = new Date().getDate();
  const depart = Math.min(jour + 3, 22);
  const jourBouton = (n) => page.locator("button", { hasText: new RegExp(`^${n}$`) }).first();
  await jourBouton(depart).click({ timeout: 3000 }).catch(() => console.log("  pas de date de départ"));
  await pause(300);
  await jourBouton(depart + 5).click({ timeout: 3000 }).catch(() => console.log("  pas de date de retour"));
  await pause(2500);
  const continuer = async () => {
    await page.getByRole("button", { name: /^continuer$/i }).last().click({ timeout: 4000 }).catch(() => console.log("  pas de « Continuer »"));
    await pause(900);
  };
  await continuer();
  await page.locator("[role=radio]").first().click({ timeout: 3000 }).catch(() => {});
  await pause(300);
  await page.locator("[role=radiogroup]").nth(1).locator("[role=radio]").first().click({ timeout: 3000 }).catch(() => {});
  await pause(300);
  await continuer();
  await page.getByRole("button", { name: /Préparer ma valise|Continuer/i }).last().click({ timeout: 4000 }).catch(() => console.log("  pas de « Préparer ma valise »"));
  await pause(10000);
  // L'ONGLET « TENUES » DE LA VALISE GÉNÉRÉE (04/12/2026, demandé : « montre l'onglet Tenues ») : les looks composés pour le séjour.
  await page.locator("button, [role=tab]", { hasText: /^Tenues/ }).first().click({ timeout: 4000 }).catch(() => console.log("  pas d'onglet Tenues"));
  await pause(2000);
  await page.evaluate(() => {
    const cible = [...document.querySelectorAll("button")].find((e) => /^Tenues/.test(e.textContent?.trim() ?? ""));
    const zone = cible?.closest(".overflow-y-auto, .scrollarea") ?? document.scrollingElement;
    if (cible && zone) zone.scrollTop += cible.getBoundingClientRect().top - 110;
  });
  await pause(1500);
  await ecran(page, "4-valise", genre);

  // 5. Le profil stylistique : l'étape du style.
  await page.goto(BASE);
  await pause(5000);
  await page.getByRole("button", { name: /^Refuser$/i }).first().click({ timeout: 2000 }).catch(() => {});
  await page.getByRole("button", { name: "Mon profil" }).first().click({ timeout: 5000 }).catch(() => console.log("  pas d'avatar"));
  await pause(1200);
  await page.locator("button", { hasText: /^Style/ }).first().click({ timeout: 5000 }).catch(() => console.log("  pas de ligne Style"));
  await pause(2500);
  await ecran(page, "5-style", genre);

  await ctx.close();
}
await browser.close();
