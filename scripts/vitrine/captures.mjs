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

/*
 * LE RELAIS DE « L'ESPRIT DU SÉJOUR » (05/12/2026, cf. src/lib/vitrine.ts) : la demande de l'app vers /vitrine/conseils part d'ici vers
 * la fonction `conseils-valise`, avec la clé du workflow. Sans clé (machine locale), le relais n'existe pas : la carte montre les
 * faits du rappel, comme sans IA.
 */
const SB_URL = process.env.SUPABASE_URL;
const SB_CLE = process.env.SB_SECRET_KEY;
async function relaisConseils(route) {
  // Jusqu'à trois demandes : une réponse que le contrôle de la fonction refuse donne { conseils: null }, et la suivante peut passer.
  let dernier = { status: 502, texte: "{}" };
  for (let essai = 1; essai <= 3; essai++) {
    try {
      const r = await fetch(`${SB_URL}/functions/v1/conseils-valise`, {
        method: "POST",
        headers: { Authorization: `Bearer ${SB_CLE}`, apikey: SB_CLE, "Content-Type": "application/json" },
        body: route.request().postData() ?? "{}",
      });
      const texte = await r.text();
      const redige = r.ok && JSON.parse(texte)?.conseils != null;
      console.log(`  conseils-valise : ${r.status}, essai ${essai}${redige ? ", rédigés" : r.ok ? ", refusés par le contrôle" : ` ${texte.slice(0, 120)}`}`);
      dernier = { status: r.status, texte };
      if (redige || !r.ok) break;
    } catch (err) {
      console.log(`  conseils-valise : échec ${err?.message ?? err}`);
    }
  }
  await route.fulfill({ status: dernier.status, contentType: "application/json", body: dernier.texte });
}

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
  if (SB_URL && SB_CLE) await page.route("**/vitrine/conseils", relaisConseils);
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

  // 6. L'ESPRIT DU SÉJOUR (05/12/2026, demandé : « régénère-les avec l'onglet L'esprit du séjour ») : la même valise, son quatrième
  // onglet, une fois les conseils rédigés (jusqu'à 30 s) ; la rangée d'onglets en haut de l'écran.
  await page.getByRole("tab", { name: "L'esprit du séjour" }).click({ timeout: 4000 }).catch(() => console.log("  pas d'onglet L'esprit du séjour"));
  await page.getByText("Tout en douceur").waitFor({ timeout: 60000 }).catch(() => console.log("  conseils non rédigés : la carte montre les faits"));
  await pause(800);
  await page.evaluate(() => {
    const cible = document.querySelector('[role=tablist][aria-label="Contenu de la valise"]');
    const zone = cible?.closest(".overflow-y-auto, .scrollarea");
    const ascendant = zone?.parentElement?.closest(".overflow-y-auto, .scrollarea") ?? zone;
    if (cible && ascendant) ascendant.scrollTop += cible.getBoundingClientRect().top - 110;
  });
  await pause(1200);
  await ecran(page, "6-esprit", genre);

  // 5. Le profil stylistique : l'étape du style.
  await page.goto(BASE);
  await pause(5000);
  // (la page rechargée garde le relais : page.route vaut pour toute la vie de la page)
  await page.getByRole("button", { name: /^Refuser$/i }).first().click({ timeout: 2000 }).catch(() => {});
  await page.getByRole("button", { name: "Mon profil" }).first().click({ timeout: 5000 }).catch(() => console.log("  pas d'avatar"));
  await pause(1200);
  await page.locator("button", { hasText: /^Style/ }).first().click({ timeout: 5000 }).catch(() => console.log("  pas de ligne Style"));
  await pause(2500);
  await ecran(page, "5-style", genre);

  await ctx.close();
}
await browser.close();
