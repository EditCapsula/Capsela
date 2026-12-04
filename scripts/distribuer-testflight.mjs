// DISTRIBUER UN BUILD AUX TESTEURS EXTERNES (04/12/2026, demandé : une testeuse restait sur la 2.0 build 9 ; les testeurs externes ne
// reçoivent un build que s'il est ajouté à leur groupe, puis vérifié par Apple). Lancé par ios-construire.yml après l'envoi à TestFlight :
//   1. attend que le build (version + numéro) ait fini son traitement chez Apple ;
//   2. remplit « Nouveautés à tester » (exigé pour les testeurs externes) ;
//   3. l'ajoute au groupe externe (par défaut « Testeurs CANAL+ ») ;
//   4. le soumet à la vérification bêta d'Apple (sans effet, et sans échec, si la version est déjà validée).
// Clé d'API App Store Connect : les mêmes secrets que la construction. Les fonctions de calcul sont pures et testées
// (src/lib/__tests__/distribuerTestflight.test.ts) ; les appels réseau sont dans `distribuer`.
import { createSign } from "node:crypto";

const API = "https://api.appstoreconnect.apple.com";

const base64url = (b) => Buffer.from(b).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

/** Le jeton de l'API App Store Connect (ES256, 20 minutes au plus). */
export function jetonApi({ cleId, emetteur, clePrivee, maintenant = Math.floor(Date.now() / 1000) }) {
  const entete = base64url(JSON.stringify({ alg: "ES256", kid: cleId, typ: "JWT" }));
  const charge = base64url(JSON.stringify({ iss: emetteur, iat: maintenant, exp: maintenant + 15 * 60, aud: "appstoreconnect-v1" }));
  const signature = createSign("SHA256").update(`${entete}.${charge}`).sign({ key: clePrivee, dsaEncoding: "ieee-p1363" });
  return `${entete}.${charge}.${base64url(signature)}`;
}

/** Le build attendu parmi ceux que l'API rend : même numéro, même version. */
export function trouverBuild(reponse, numero, version) {
  const versions = new Map((reponse.included ?? []).filter((i) => i.type === "preReleaseVersions").map((i) => [i.id, i.attributes?.version]));
  return (reponse.data ?? []).find((b) => b.attributes?.version === String(numero) && versions.get(b.relationships?.preReleaseVersion?.data?.id) === String(version)) ?? null;
}

/** Une erreur de soumission qui veut dire « rien à faire » (déjà soumis, ou version déjà validée). */
export function soumissionDejaFaite(statut, corps) {
  if (statut !== 409 && statut !== 422) return false;
  return /already|déjà|ALREADY_EXISTS|not required|STATE_ERROR/i.test(JSON.stringify(corps ?? ""));
}

async function appel(env, methode, chemin, corps) {
  const r = await fetch(`${API}${chemin}`, {
    method: methode,
    headers: { Authorization: `Bearer ${jetonApi(env)}`, "Content-Type": "application/json" },
    body: corps ? JSON.stringify(corps) : undefined,
  });
  const texte = await r.text();
  let json = null;
  try {
    json = texte ? JSON.parse(texte) : null;
  } catch {
    json = texte;
  }
  return { statut: r.status, ok: r.ok, json };
}

async function exiger(env, methode, chemin, corps) {
  const r = await appel(env, methode, chemin, corps);
  if (!r.ok) throw new Error(`${methode} ${chemin} : ${r.statut} ${JSON.stringify(r.json).slice(0, 400)}`);
  return r.json;
}

const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));

export async function distribuer(env) {
  const { bundleId, version, numero, groupe, nouveautes } = env;
  const apps = await exiger(env, "GET", `/v1/apps?filter[bundleId]=${encodeURIComponent(bundleId)}`);
  const app = apps.data?.[0];
  if (!app) throw new Error(`Aucune app « ${bundleId} » dans App Store Connect.`);

  // 1. Le build, une fois traité (de quelques minutes à une heure).
  let build = null;
  for (let essai = 0; essai < 60; essai++) {
    const r = await exiger(env, "GET", `/v1/builds?filter[app]=${app.id}&filter[version]=${numero}&include=preReleaseVersion&limit=20`);
    build = trouverBuild(r, numero, version);
    const etat = build?.attributes?.processingState;
    console.log(`Build ${version} (${numero}) : ${etat ?? "pas encore visible"}`);
    if (etat === "VALID") break;
    if (etat === "FAILED" || etat === "INVALID") throw new Error(`Traitement du build refusé par Apple (${etat}).`);
    build = null;
    await attendre(60_000);
  }
  if (!build) throw new Error("Le build n'a pas fini son traitement en une heure : l'ajouter au groupe à la main dans App Store Connect.");

  // 2. « Nouveautés à tester » en français.
  const locs = await exiger(env, "GET", `/v1/builds/${build.id}/betaBuildLocalizations`);
  const fr = locs.data?.find((l) => l.attributes?.locale?.startsWith("fr"));
  if (fr) await exiger(env, "PATCH", `/v1/betaBuildLocalizations/${fr.id}`, { data: { type: "betaBuildLocalizations", id: fr.id, attributes: { whatsNew: nouveautes } } });
  else
    await exiger(env, "POST", "/v1/betaBuildLocalizations", {
      data: { type: "betaBuildLocalizations", attributes: { locale: "fr-FR", whatsNew: nouveautes }, relationships: { build: { data: { type: "builds", id: build.id } } } },
    });
  console.log("Nouveautés à tester : renseignées.");

  // 3. Le groupe externe.
  const groupes = await exiger(env, "GET", `/v1/betaGroups?filter[app]=${app.id}&filter[name]=${encodeURIComponent(groupe)}`);
  const g = groupes.data?.find((x) => x.attributes?.name === groupe);
  if (!g) throw new Error(`Aucun groupe de testeurs « ${groupe} » pour cette app.`);
  await exiger(env, "POST", `/v1/betaGroups/${g.id}/relationships/builds`, { data: [{ type: "builds", id: build.id }] });
  console.log(`Build ajouté au groupe « ${groupe} ».`);

  // 4. La vérification bêta d'Apple.
  const s = await appel(env, "POST", "/v1/betaAppReviewSubmissions", { data: { type: "betaAppReviewSubmissions", relationships: { build: { data: { type: "builds", id: build.id } } } } });
  if (s.ok) console.log("Build soumis à la vérification bêta d'Apple : les testeurs le recevront une fois validé.");
  else if (soumissionDejaFaite(s.statut, s.json)) console.log("Vérification bêta : rien à soumettre (déjà soumis ou version déjà validée).");
  else throw new Error(`Soumission à la vérification bêta : ${s.statut} ${JSON.stringify(s.json).slice(0, 400)}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const env = {
    cleId: process.env.APP_STORE_CONNECT_KEY_ID,
    emetteur: process.env.APP_STORE_CONNECT_ISSUER_ID,
    clePrivee: process.env.APP_STORE_CONNECT_KEY,
    bundleId: process.env.BUNDLE_ID || "app.capsela",
    version: process.env.VERSION,
    numero: process.env.NUMERO,
    groupe: process.env.GROUPE || "Testeurs CANAL+",
    nouveautes:
      process.env.NOUVEAUTES ||
      "Nouvelle version de Capsela. Teste les écrans que tu utilises d'habitude et signale tout ce qui te surprend avec « Envoyer une évaluation ».",
  };
  for (const [k, v] of Object.entries(env)) if (!v) throw new Error(`Paramètre manquant : ${k}`);
  distribuer(env).catch((e) => {
    console.error(`::error::${e.message}`);
    process.exit(1);
  });
}
