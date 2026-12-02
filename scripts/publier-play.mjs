// ENVOI DU .AAB DANS LA PLAY CONSOLE (02/12/2026, demandé : être autonome sur les mises à jour, sans télécharger ni déposer le fichier
// à la main). Appelé par .github/workflows/android-construire.yml, après la construction.
//
// Pourquoi un script à nous plutôt qu'une action GitHub tierce : la clé du compte de service donne le droit de publier l'app. Elle ne
// passe ici que par Node (sans dépendance) et par les serveurs de Google — aucun code extérieur relu ou non ne la reçoit.
//
// API Google Play Developer v3 (androidpublisher) : un « edit » (brouillon de modification) est ouvert, le .aab y est envoyé, puis le
// fichier de désobscurcissement (mapping.txt, pour lire les plantages), puis la piste reçoit la release ; l'edit est enfin validé.
//
// Entrées (variables d'environnement) :
//   CLE_PLAY       le JSON du compte de service (secret GOOGLE_PLAY_SERVICE_ACCOUNT_JSON)
//   PAQUET         l'identifiant de l'app (app.capsela)
//   AAB            le chemin du .aab ; MAPPING, celui de mapping.txt (facultatif)
//   PISTE          internal | alpha | beta
//   STATUT         draft | completed
//   NOM_RELEASE    le nom affiché dans la Play Console (« 2.8 (111) »)
//   NOUVEAUTES     le texte « Nouveautés » en français (facultatif)

import { createSign } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";

const API = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications";
const UPLOAD = "https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications";
const PISTES = new Set(["internal", "alpha", "beta"]);
const STATUTS = new Set(["draft", "completed"]);

function arreter(message) {
  console.log(`::error::${message}`);
  process.exit(1);
}

const env = process.env;
const paquet = env.PAQUET;
const piste = env.PISTE;
const statut = env.STATUT;
if (!env.CLE_PLAY) arreter("Clé du compte de service absente.");
if (!paquet) arreter("Identifiant de l'app absent.");
if (!PISTES.has(piste)) arreter(`Piste inconnue : « ${piste} ».`);
if (!STATUTS.has(statut)) arreter(`Statut inconnu : « ${statut} ».`);
if (!env.AAB || !existsSync(env.AAB)) arreter(`Fichier .aab introuvable : ${env.AAB}`);

/**
 * LA CLÉ COLLÉE DANS LE SECRET (02/12/2026, signalé : « n'est pas un JSON valide » au premier essai). Les accidents de copier-coller les
 * plus courants sont réparés : espaces et marque d'ordre d'octets autour, guillemets qui entourent tout, guillemets typographiques
 * (“ ” ‘ ’) d'une app de notes, fichier encodé en base64. Sinon, le message dit ce qui ne va pas — longueur, premier et dernier
 * caractère attendus, présence des champs — sans jamais afficher la clé.
 */
function lireCle(brut) {
  let t = brut.replace(/^\uFEFF/, "").trim();
  if ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"') && !t.startsWith('"{'))) t = t.slice(1, -1).trim();
  if (!t.startsWith("{") && /^[A-Za-z0-9+/=\s]+$/.test(t)) {
    try {
      const decode = Buffer.from(t, "base64").toString("utf8").trim();
      if (decode.startsWith("{")) t = decode;
    } catch {
      // pas du base64 : on garde le texte tel quel
    }
  }
  t = t.replace(/[\u201C\u201D\u201E\u00AB\u00BB]/g, '"').replace(/[\u2018\u2019]/g, "'");
  try {
    return JSON.parse(t);
  } catch {
    const constats = [
      `${t.length} caractères (une clé fait environ 2 300 caractères)`,
      t.startsWith("{") ? "commence bien par {" : "ne commence pas par {",
      t.endsWith("}") ? "finit bien par }" : "ne finit pas par }",
      t.includes("private_key") ? "contient private_key" : "ne contient pas private_key",
      t.includes("client_email") ? "contient client_email" : "ne contient pas client_email",
    ];
    arreter(
      `La clé du compte de service n'est pas un JSON valide : ${constats.join(", ")}. Colle le contenu ENTIER du fichier .json téléchargé chez Google, ouvert dans un éditeur de texte brut (docs/publication-android.md).`
    );
  }
}

const compte = lireCle(env.CLE_PLAY);
if (!compte.client_email || !compte.private_key) arreter("La clé du compte de service n'a pas de client_email ou de private_key : ce n'est pas le fichier de clé d'un compte de service.");

const b64url = (b) => Buffer.from(b).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

/** Le jeton d'accès Google (OAuth 2, assertion JWT signée par la clé du compte de service). */
async function jeton() {
  const maintenant = Math.floor(Date.now() / 1000);
  const entete = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const corps = b64url(
    JSON.stringify({
      iss: compte.client_email,
      scope: "https://www.googleapis.com/auth/androidpublisher",
      aud: "https://oauth2.googleapis.com/token",
      iat: maintenant,
      exp: maintenant + 3600,
    })
  );
  const signature = createSign("RSA-SHA256").update(`${entete}.${corps}`).sign(compte.private_key);
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${entete}.${corps}.${b64url(signature)}` }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token) arreter(`Google a refusé la clé du compte de service (${r.status}) : ${d.error_description || d.error || "réponse illisible"}.`);
  return d.access_token;
}

async function appel(jetonAcces, methode, url, { json, octets } = {}) {
  const r = await fetch(url, {
    method: methode,
    headers: {
      Authorization: `Bearer ${jetonAcces}`,
      ...(json ? { "Content-Type": "application/json" } : {}),
      ...(octets ? { "Content-Type": "application/octet-stream" } : {}),
    },
    body: json ? JSON.stringify(json) : octets,
  });
  const texte = await r.text();
  let d = {};
  try {
    d = texte ? JSON.parse(texte) : {};
  } catch {
    d = { brut: texte };
  }
  if (!r.ok) {
    const detail = d.error?.message || d.brut || texte;
    const conseil =
      r.status === 403
        ? " Vérifie que le compte de service est invité dans la Play Console (Utilisateurs et autorisations) avec le droit de publier des versions de test."
        : "";
    arreter(`Play Console (${methode} ${url.split("/applications/")[1] ?? url}) : ${r.status} ${detail}.${conseil}`);
  }
  return d;
}

const acces = await jeton();
const base = `${API}/${paquet}`;
const edit = await appel(acces, "POST", `${base}/edits`, { json: {} });
console.log(`Edit ouvert : ${edit.id}`);

const bundle = await appel(acces, "POST", `${UPLOAD}/${paquet}/edits/${edit.id}/bundles?uploadType=media`, { octets: readFileSync(env.AAB) });
const versionCode = bundle.versionCode;
console.log(`.aab envoyé : versionCode ${versionCode}`);

if (env.MAPPING && existsSync(env.MAPPING)) {
  await appel(acces, "POST", `${UPLOAD}/${paquet}/edits/${edit.id}/apks/${versionCode}/deobfuscationFiles/proguard?uploadType=media`, {
    octets: readFileSync(env.MAPPING),
  });
  console.log("Fichier de désobscurcissement envoyé.");
}

const release = {
  name: env.NOM_RELEASE || String(versionCode),
  versionCodes: [String(versionCode)],
  status: statut,
  ...(env.NOUVEAUTES?.trim() ? { releaseNotes: [{ language: "fr-FR", text: env.NOUVEAUTES.trim().slice(0, 500) }] } : {}),
};
await appel(acces, "PUT", `${base}/edits/${edit.id}/tracks/${piste}`, { json: { track: piste, releases: [release] } });
await appel(acces, "POST", `${base}/edits/${edit.id}:commit`);

const nomsPistes = { internal: "Test interne", alpha: "Test fermé", beta: "Test ouvert" };
console.log(
  statut === "draft"
    ? `Release ${release.name} en brouillon sur « ${nomsPistes[piste]} » : à publier dans la Play Console (Examiner la release).`
    : `Release ${release.name} publiée sur « ${nomsPistes[piste]} » : elle part en examen chez Google.`
);
console.log(`::notice::Capsela ${release.name} envoyée dans la Play Console, piste « ${nomsPistes[piste]} », ${statut === "draft" ? "en brouillon" : "publiée"}.`);
